const {
  as, useDatabase, newStudent, loginAdmin, createStudent, createReport, createClaim,
} = require('../setup/helpers');

useDatabase();
let admin; let siti; let budi;
beforeAll(async () => {
  [admin, siti, budi] = [await loginAdmin(), await createStudent(), await createStudent()];
});

describe('categories', () => {
  const body = { name: 'Sports equipment', icon: 'other', customFields: [{ label: 'Shoe size', type: 'number', required: true }] };

  test('the seed creates the eight default categories (CAT-6)', async () => {
    expect((await as(siti).get('/api/categories')).body.data.categories).toHaveLength(8);
  });

  test('admin creates, reads, edits, searches and deletes', async () => {
    const created = await as(admin).post('/api/categories').send(body);
    expect(created.status).toBe(201);
    const { id, customFields } = created.body.data.category;
    expect(customFields[0].key).toBe('shoe_size');
    await as(admin).put(`/api/categories/${id}`).send({ ...body, name: 'Sports gear' }).expect(200);
    expect((await as(siti).get('/api/categories').query({ q: 'GEAR' })).body.data.categories).toHaveLength(1);
    await as(admin).delete(`/api/categories/${id}`).expect(200);
    await as(admin).get(`/api/categories/${id}`).expect(404);
  });

  test('refuses students, duplicate names and deleting a used category', async () => {
    await as(siti).post('/api/categories').send(body).expect(403);
    await as(admin).post('/api/categories').send({ ...body, name: 'KEYS' }).expect(409);
    const report = await createReport(siti);
    await as(admin).delete(`/api/categories/${report.category.id}`).expect(409);
  });
});

describe('students', () => {
  test('admin creates, reads, edits, searches and deletes', async () => {
    const data = newStudent({ fullName: 'Rina Wulandari' });
    const { id } = (await as(admin).post('/api/users').send(data).expect(201)).body.data.user;
    await as(admin).put(`/api/users/${id}`).send({ ...data, fullName: 'Rina W' }).expect(200);
    expect((await as(admin).get('/api/users').query({ q: 'rina', active: 'true' })).body.data.users[0].fullName).toBe('Rina W');
    expect((await as(admin).get('/api/users').query({ q: 'rina', active: 'false' })).body.data.total).toBe(0);
    await as(admin).delete(`/api/users/${id}`).expect(200);
    await as(admin).get(`/api/users/${id}`).expect(404);
  });

  test('refuses students, conflicts, admins as targets and deleting an active reporter', async () => {
    await as(siti).get('/api/users').expect(403);
    await as(admin).get(`/api/users/${admin.user.id}`).expect(404);
    const { fullName, nim } = siti.user;
    await as(admin).put(`/api/users/${siti.user.id}`).send({ fullName, nim, email: budi.user.email }).expect(409);
    await createReport(siti);
    await as(admin).delete(`/api/users/${siti.user.id}`).expect(409);
  });

  test('a user edits their own name and phone only', async () => {
    const res = await as(budi).put('/api/users/me').send({ fullName: 'Budi S', phone: '', role: 'ADMIN' });
    expect(res.body.data.user).toMatchObject({ fullName: 'Budi S', phone: null, role: 'STUDENT' });
  });
});

describe('saved items (SAV-2 to SAV-6)', () => {
  test('a student saves, reads, edits, searches and removes', async () => {
    const report = await createReport(siti, { title: 'Green bottle' });
    const res = await as(budi).post('/api/saved-items').send({ reportId: report.id });
    expect(res.status).toBe(201);
    const { id } = res.body.data.savedItem;
    await as(budi).post('/api/saved-items').send({ reportId: report.id }).expect(409);
    await as(budi).put(`/api/saved-items/${id}`).send({ note: 'Ask the library' }).expect(200);
    const found = async (q) => (await as(budi).get('/api/saved-items').query({ q })).body.data.total;
    expect([await found('ask the'), await found('bottle'), await found('nothing')]).toEqual([1, 1, 0]);
    await as(siti).get(`/api/saved-items/${id}`).expect(404);
    await as(siti).delete(`/api/saved-items/${id}`).expect(404);
    await as(budi).delete(`/api/saved-items/${id}`).expect(200);
    await as(budi).get(`/api/saved-items/${id}`).expect(404);
  });

  test('validates input, clears all, and follows deleted reports', async () => {
    const [a, b] = [await createReport(siti), await createReport(siti)];
    await as(budi).post('/api/saved-items').send({}).expect(400);
    await as(budi).post('/api/saved-items').send({ reportId: 999999 }).expect(404);
    await as(budi).post('/api/saved-items').send({ reportId: a.id, note: 'x'.repeat(201) }).expect(400);
    await as(admin).get('/api/saved-items').expect(403);
    await as(budi).post('/api/saved-items').send({ reportId: a.id }).expect(201);
    await as(budi).post('/api/saved-items').send({ reportId: b.id }).expect(201);
    await as(siti).delete(`/api/reports/${a.id}`).expect(200);
    const total = async () => (await as(budi).get('/api/saved-items')).body.data.total;
    expect(await total()).toBe(1);
    await as(budi).delete('/api/saved-items').expect(200);
    expect(await total()).toBe(0);
  });
});

test('dashboard counters follow the data (DSH-1)', async () => {
  await as(siti).get('/api/admin/stats').expect(403);
  const stats = async () => (await as(admin).get('/api/admin/stats')).body.data;
  const before = await stats();
  const item = await createReport(siti, { type: 'FOUND' });
  const claim = await createClaim(budi, item.id);
  expect(await stats()).toMatchObject({ openFound: before.openFound + 1, pendingClaims: before.pendingClaims + 1 });
  await as(admin).patch(`/api/claims/${claim.id}/review`).send({ decision: 'APPROVED' }).expect(200);
  await as(admin).patch(`/api/reports/${item.id}/status`).send({ status: 'RETURNED' }).expect(200);
  const after = await stats();
  expect(after).toMatchObject({ openFound: before.openFound, returnedThisMonth: before.returnedThisMonth + 1 });
  expect(after.newestReports[0].id).toBe(item.id);
});
