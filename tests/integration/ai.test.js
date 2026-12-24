const { app, as, useDatabase, createStudent, PNG } = require('../setup/helpers');
const env = require('../../src/config/env');
const request = require('supertest');

useDatabase();
let siti; let gemini;
beforeAll(async () => { siti = await createStudent(); });
beforeEach(() => {
  gemini = jest.spyOn(global, 'fetch');
  jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

const reply = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });
const answers = (answer) => gemini.mockResolvedValue(reply({
  status: 'completed',
  steps: [{ type: 'thought' }, { type: 'model_output', content: [{ type: 'text', text: JSON.stringify(answer) }] }],
}));
const suggest = (session = siti, file = PNG) => as(session).post('/api/reports/suggest').attach('photo', file, 'p.png');
const WALLET = {
  recognized: true, title: ' Black leather wallet ', category: 'Wallets and Cards', description: 'Black wallet.',
  details: [{ label: 'Color', value: 'Black' }, { label: 'Serial number', value: '123' }],
};

test('suggests the fields of the matching category only (AI-1)', async () => {
  answers(WALLET);
  const res = await suggest();
  expect(res.status).toBe(200);
  expect(res.body.data.suggestion).toEqual({
    title: 'Black leather wallet', categoryId: expect.any(Number), description: 'Black wallet.', attributes: { color: 'Black' },
  });
  const [, options] = gemini.mock.calls[0];
  const sent = JSON.parse(options.body);
  expect(sent.store).toBe(false);
  expect(sent.input[1]).toEqual({ type: 'image', data: PNG.toString('base64'), mime_type: 'image/png' });
  expect(JSON.stringify(res.body)).not.toContain('test-key');
});

test('cuts long text and drops unknown categories and bad numbers', async () => {
  answers({ ...WALLET, title: 'x'.repeat(300), description: 'y'.repeat(900), category: 'Spaceships' });
  const { suggestion } = (await suggest()).body.data;
  expect([suggestion.title.length, suggestion.description.length, suggestion.categoryId]).toEqual([100, 500, null]);
  answers({ ...WALLET, category: 'Keys', details: [{ label: 'Number of keys', value: 'many' }] });
  expect((await suggest()).body.data.suggestion.attributes).toEqual({});
});

test('says so when the photo shows no item', async () => {
  answers({ ...WALLET, recognized: false });
  expect((await suggest()).status).toBe(422);
});

test('checks the login and the photo before calling Gemini', async () => {
  await request(app()).post('/api/reports/suggest').expect(401);
  await as(siti).post('/api/reports/suggest').expect(400);
  expect((await suggest(siti, Buffer.from('not an image'))).status).toBe(400);
  expect(gemini).not.toHaveBeenCalled();
});

test.each([
  ['the quota is used up', () => gemini.mockResolvedValue(reply({ error: { message: 'quota' } }, 429))],
  ['Gemini does not answer', () => gemini.mockRejectedValue(new Error('timeout'))],
  ['the answer is not JSON', () => gemini.mockResolvedValue(reply({ steps: [] }))],
])('answers 503 when %s', async (_, prepare) => {
  prepare();
  const res = await suggest();
  expect(res.status).toBe(503);
  expect(res.body.message).toMatch(/fill the form yourself/);
});

test('asks the second model when the first one is busy', async () => {
  answers(WALLET);
  gemini.mockResolvedValueOnce(reply({ error: { message: 'high demand' } }, 503));
  expect((await suggest()).status).toBe(200);
  expect(gemini.mock.calls.map(([, options]) => JSON.parse(options.body).model)).toEqual(['first-model', 'second-model']);
});

test('is off without an API key', async () => {
  const key = env.geminiApiKey;
  env.geminiApiKey = '';
  expect((await suggest()).status).toBe(503);
  env.geminiApiKey = key;
  expect(gemini).not.toHaveBeenCalled();
});

test('each user has 20 suggestions per day (AI-4)', async () => {
  answers(WALLET);
  const [budi, rina] = [await createStudent(), await createStudent()];
  for (let i = 0; i < 20; i += 1) expect((await suggest(budi)).status).toBe(200);
  expect((await suggest(budi)).status).toBe(429);
  expect((await suggest(rina)).status).toBe(200);
});
