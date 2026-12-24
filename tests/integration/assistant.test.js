const {
  app, as, useDatabase, createStudent, loginAdmin, createReport, createClaim, categoryId,
} = require('../setup/helpers');
const request = require('supertest');

useDatabase();
let admin; let siti; let budi; let gemini;
beforeAll(async () => {
  admin = await loginAdmin();
  siti = await createStudent({ fullName: 'Siti Aminah' });
  budi = await createStudent({ fullName: 'Budi Santoso' });
});
beforeEach(() => {
  gemini = jest.spyOn(global, 'fetch');
  jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

const reply = (answer) => ({
  ok: true, status: 200, json: async () => ({ steps: [{ type: 'model_output', content: [{ type: 'text', text: JSON.stringify(answer) }] }] }),
});
// Gemini gives these answers one after another.
const answers = (...list) => list.forEach((answer) => gemini.mockResolvedValueOnce(reply(answer)));
const ask = (text, session = admin) => as(session).post('/api/admin/assistant').send({ messages: [{ from: 'admin', text }] });
const sent = (call) => JSON.parse(JSON.parse(gemini.mock.calls[call][1].body).input[0].text);
const run = ({ method, path, body }) => as(admin)[method.toLowerCase()](path).send(body);
const propose = async (answer) => {
  answers({ step: 'PROPOSE', reply: 'Please confirm.', ...answer });
  const res = await ask('do it');
  expect(res.status).toBe(200);
  return res.body.data.action;
};

test('only admins can use the assistant (AST-1)', async () => {
  await request(app()).post('/api/admin/assistant').send({}).expect(401);
  expect((await ask('hello', siti)).status).toBe(403);
  expect(gemini).not.toHaveBeenCalled();
});

test('the last message must be a text from the admin', async () => {
  const send = (body) => as(admin).post('/api/admin/assistant').send(body);
  await send({}).expect(400);
  await send({ messages: 'hello' }).expect(400);
  await send({ messages: [null, { from: 'admin', text: '  ' }] }).expect(400);
  await send({ messages: [{ from: 'admin', text: 'hi' }, { from: 'assistant', text: 'hello' }] }).expect(400);
  expect(gemini).not.toHaveBeenCalled();
});

test('looks up records and answers without sending private data (AST-2, AST-5)', async () => {
  const report = await createReport(siti, { type: 'FOUND', title: 'Blue umbrella' });
  const claim = await createClaim(budi, report.id);
  answers(
    { step: 'LOOKUP', list: 'CLAIMS', status: 'pending', reply: '' },
    { step: 'LOOKUP', list: 'STUDENTS', query: 'Budi', reply: '' },
    { step: 'LOOKUP', list: 'REPORTS', type: 'FOUND', query: 'umbrella', reply: '' },
    { step: 'LOOKUP', list: 'DASHBOARD', reply: '' },
    { step: 'ANSWER', reply: `claim #${claim.id} is waiting` },
  );
  const res = await ask('Which claims are waiting?');
  expect(res.body.data).toEqual({ reply: `claim #${claim.id} is waiting`, action: null });
  const { lookups } = sent(4);
  expect(lookups[0].result.rows).toEqual([expect.objectContaining({ id: claim.id, claimant: 'Budi Santoso', item: 'Blue umbrella' })]);
  expect(lookups[1].result.rows[0]).toMatchObject({ name: 'Budi Santoso', claims: 1 });
  expect(lookups[2].result.rows[0]).toMatchObject({ id: report.id, reporter: 'Siti Aminah' });
  expect(lookups[3].result.pendingClaims).toBe(1);
  const everything = JSON.stringify(gemini.mock.calls);
  [budi.user.nim, budi.user.email, '081234567890', 'inner pocket', '/uploads/'].forEach((secret) => expect(everything).not.toContain(secret));
});

test('a proposal changes nothing until the admin confirms it (AST-3)', async () => {
  const report = await createReport(siti, { title: 'Red bottle' });
  const status = async () => (await as(admin).get(`/api/reports/${report.id}`)).body.data.report.status;
  const action = await propose({ action: 'CLOSE_REPORT', id: report.id });
  expect(action.message).toBe(`Report #${report.id} "Red bottle" (now OPEN) will be closed.`);
  expect(await status()).toBe('OPEN');
  expect((await run(action)).status).toBe(200);
  expect(await status()).toBe('CLOSED');
  expect((await run(await propose({ action: 'REOPEN_REPORT', id: report.id }))).status).toBe(200);
  expect((await run(await propose({ action: 'DELETE_REPORT', id: report.id }))).status).toBe(200);
  await as(admin).get(`/api/reports/${report.id}`).expect(404);
});

test('claims: approve, return and reject', async () => {
  const report = await createReport(siti, { type: 'FOUND' });
  const claim = await createClaim(budi, report.id);
  expect((await run(await propose({ action: 'APPROVE_CLAIM', id: claim.id }))).body.data.claim.status).toBe('APPROVED');
  expect((await run(await propose({ action: 'MARK_RETURNED', id: report.id }))).body.data.report.status).toBe('RETURNED');

  const second = await createClaim(budi, (await createReport(siti, { type: 'FOUND' })).id);
  const reject = await propose({ action: 'REJECT_CLAIM', id: second.id, note: 'The color does not match' });
  expect(reject).toMatchObject({ danger: true, message: expect.stringContaining('The color does not match') });
  expect((await run(reject)).body.data.claim).toMatchObject({ status: 'REJECTED', adminNote: 'The color does not match' });
});

test('students and categories', async () => {
  const rina = await createStudent({ fullName: 'Rina Wati' });
  const { id } = rina.user;
  expect((await run(await propose({ action: 'DEACTIVATE_STUDENT', id }))).body.data.user).toMatchObject({ isActive: false, email: rina.user.email });
  expect((await run(await propose({ action: 'ACTIVATE_STUDENT', id }))).body.data.user.isActive).toBe(true);
  expect((await run(await propose({ action: 'DELETE_STUDENT', id }))).status).toBe(200);

  expect((await run(await propose({ action: 'CREATE_CATEGORY', name: 'Umbrellas' }))).status).toBe(201);
  const category = await categoryId(admin, 'Umbrellas');
  expect((await run(await propose({ action: 'RENAME_CATEGORY', id: category, name: 'Rain gear' }))).body.data.category.name).toBe('Rain gear');
  expect((await run(await propose({ action: 'DELETE_CATEGORY', id: category }))).status).toBe(200);
});

test('a wrong proposal goes back to Gemini and never reaches the admin (AST-4)', async () => {
  answers(
    { step: 'PROPOSE', action: 'DELETE_REPORT', id: 99999, reply: '' },
    { step: 'PROPOSE', action: 'constructor', id: 1, reply: '' },
    { step: 'PROPOSE', action: 'DELETE_STUDENT', id: admin.user.id, reply: '' }, // admins are not students
    { step: 'LOOKUP', list: 'PASSWORDS', reply: '' },
    { step: 'ANSWER', reply: 'I could not find it.' },
  );
  expect((await ask('delete report 99999')).body.data).toEqual({ reply: 'I could not find it.', action: null });
  expect(sent(4).lookups.map((l) => l.error)).toEqual(['Report not found', 'Unknown action', 'Student not found', 'Unknown list']);
});

test('answers 503 when Gemini fails or never finishes', async () => {
  gemini.mockRejectedValue(new Error('timeout'));
  expect((await ask('hello')).status).toBe(503);
  gemini.mockReset().mockResolvedValue(reply({ step: 'LOOKUP', list: 'DASHBOARD', reply: '' }));
  expect((await ask('hello')).status).toBe(503);
  expect(gemini).toHaveBeenCalledTimes(5);
});
