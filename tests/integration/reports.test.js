const request = require('supertest');
const {
  PNG, app, as, useDatabase, loginAdmin, createStudent, categoryId, postReport, createReport, createClaim,
} = require('../setup/helpers');
const { StoredFile } = require('../../src/models');

useDatabase();
let admin; let siti; let budi;
beforeAll(async () => {
  [admin, siti, budi] = [await loginAdmin(), await createStudent(), await createStudent()];
});

const edit = (session, report, fields = {}) => as(session).put(`/api/reports/${report.id}`).send({
  type: report.type, title: report.title, location: report.location, eventDate: report.eventDate,
  storageLocation: report.storageLocation, categoryId: report.category.id, ...fields,
});

describe('create', () => {
  test('a found report stores its photo, which can be downloaded', async () => {
    const report = await createReport(siti, { type: 'FOUND', title: 'Blue umbrella' });
    expect(report).toMatchObject({ status: 'OPEN', isOwner: true, eventDate: '2026-01-15', storageLocation: 'Security post' });
    const photo = await request(app()).get(report.photoUrl);
    expect(photo.status).toBe(200);
    expect(photo.type).toBe('image/png');
    expect(photo.body.equals(PNG)).toBe(true);
  });

  test('a found report without a photo is refused', async () => {
    const res = await postReport(siti, { type: 'FOUND' }, { photo: false });
    expect(res.status).toBe(400);
    expect(res.body.errors).toHaveProperty('photo');
  });

  test('a file that only pretends to be an image is refused and not stored', async () => {
    const before = await StoredFile.count();
    const res = await as(siti).post('/api/reports')
      .field({ type: 'LOST', title: 'Fake photo', location: 'Lab', eventDate: '2026-01-15', categoryId: await categoryId(siti, 'Others') })
      .attach('photo', Buffer.from('<script>alert(1)</script>'), { filename: 'x.png', contentType: 'image/png' });
    expect(res.status).toBe(400);
    expect(await StoredFile.count()).toBe(before);
  });

  test('a photo over 4 MB gets 413', async () => {
    const res = await as(siti).post('/api/reports').attach('photo', Buffer.alloc(4 * 1024 * 1024 + 1), 'big.png');
    expect(res.status).toBe(413);
  });

  test("the category's required extra field is checked and saved (REP-3)", async () => {
    const documents = await categoryId(siti, 'Documents');
    const missing = await postReport(siti, { categoryId: documents });
    expect(missing.body.errors).toHaveProperty(['attributes.document_type']);
    const saved = await postReport(siti, { categoryId: documents, attributes: '{"document_type":"KTM"}' });
    expect(saved.body.data.report.attributes).toEqual({ document_type: 'KTM' });
  });
});

describe('search (REP-10)', () => {
  const titles = async (query, session = budi) => (await as(session).get('/api/reports').query(query)).body.data.reports.map((r) => r.title);

  test('matches text in any case and combines filters', async () => {
    await createReport(siti, { title: 'Casio CALCULATOR', location: 'Lab 100%', eventDate: '2026-02-10' });
    expect(await titles({ q: 'calculator' })).toEqual(['Casio CALCULATOR']);
    expect(await titles({ q: 'calculator', type: 'FOUND' })).toEqual([]);
    expect(await titles({ q: 'calculator', from: '2026-02-10', to: '2026-02-10' })).toHaveLength(1);
    expect(await titles({ q: 'calculator', from: '2026-02-11' })).toEqual([]);
  });

  test('% and quotes are ordinary characters', async () => {
    expect(await titles({ q: '100%' })).toEqual(['Casio CALCULATOR']);
    expect(await titles({ q: "' OR 1=1 --" })).toEqual([]);
  });

  test('returns 20 per page', async () => {
    for (let i = 0; i < 21; i += 1) await createReport(budi, { title: `Paging item ${i}` });
    const first = (await as(budi).get('/api/reports').query({ q: 'Paging item' })).body.data;
    const second = (await as(budi).get('/api/reports').query({ q: 'Paging item', page: 2 })).body.data;
    expect([first.reports.length, first.total, first.hasMore]).toEqual([20, 21, true]);
    expect([second.reports.length, second.hasMore]).toEqual([1, false]);
  });

  test('"mine" lists only own reports', async () => {
    const { reports } = (await as(siti).get('/api/reports/mine')).body.data;
    expect(reports.length).toBeGreaterThan(0);
    expect(reports.every((r) => r.isOwner)).toBe(true);
  });
});

describe('edit and delete', () => {
  test('only the owner or an admin may edit', async () => {
    const report = await createReport(siti);
    await edit(budi, report).expect(403);
    const res = await edit(siti, report, { title: 'Brown leather wallet' });
    expect(res.body.data.report.title).toBe('Brown leather wallet');
    await edit(admin, report, { title: 'Edited by admin' }).expect(200);
  });

  test('a new photo replaces the old one', async () => {
    const report = await createReport(siti, { type: 'FOUND' });
    const res = await as(siti).put(`/api/reports/${report.id}`)
      .field({ type: 'FOUND', title: report.title, location: 'Lab', eventDate: '2026-01-15', storageLocation: 'Post', categoryId: report.category.id })
      .attach('photo', PNG, 'new.png');
    expect(res.status).toBe(200);
    expect(res.body.data.report.photoUrl).not.toBe(report.photoUrl);
    await request(app()).get(report.photoUrl).expect(404);
  });

  test('deleting removes the report, its photo and its claims', async () => {
    const report = await createReport(siti, { type: 'FOUND' });
    const claim = await createClaim(budi, report.id);
    await as(budi).delete(`/api/reports/${report.id}`).expect(403);
    await as(siti).delete(`/api/reports/${report.id}`).expect(200);
    await as(siti).get(`/api/reports/${report.id}`).expect(404);
    await as(budi).get(`/api/claims/${claim.id}`).expect(404);
    await request(app()).get(report.photoUrl).expect(404);
  });

  test.each(['abc', '0', '-1', '99999999999', '999999'])('id %s gives 404', (id) => as(siti).get(`/api/reports/${id}`).expect(404));
});

describe('status (DSH-4)', () => {
  const change = (session, id, status) => as(session).patch(`/api/reports/${id}/status`).send({ status });

  test('admin may close and reopen; other jumps give 409', async () => {
    const report = await createReport(siti, { title: 'Status example' });
    await change(siti, report.id, 'CLOSED').expect(403);
    await change(admin, report.id, 'RETURNED').expect(409);
    await change(admin, report.id, 'CLAIMED').expect(409);
    await change(admin, report.id, 'LOST').expect(400);
    await change(admin, report.id, 'CLOSED').expect(200);
    const seen = async (session) => (await as(session).get('/api/reports').query({ q: 'Status example' })).body.data.total;
    expect([await seen(budi), await seen(admin)]).toEqual([0, 1]);
    await edit(siti, report).expect(409);
    await change(admin, report.id, 'OPEN').expect(200);
  });
});

test('the phone is shown only when the reporter allows it (REP-7)', async () => {
  const hidden = await createReport(siti);
  const shown = await createReport(siti, { showContact: true });
  const phone = async (r) => (await as(budi).get(`/api/reports/${r.id}`)).body.data.report.reporter.phone;
  expect([await phone(hidden), await phone(shown)]).toEqual([null, '081234567890']);
});
