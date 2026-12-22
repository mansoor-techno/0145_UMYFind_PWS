const { Client } = require('pg');
const request = require('supertest');

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64',
);
const PASSWORD = 'Rahasia123';

// Gives the test file its own database, copied from the migrated template.
function useDatabase() {
  beforeAll(async () => {
    const client = new Client({ connectionString: `${process.env.TEST_PG_URL}/postgres` });
    await client.connect();
    // Two files may copy the template at the same time; a lock makes them take turns.
    await client.query('SELECT pg_advisory_lock(1)');
    await client.query(`CREATE DATABASE ${process.env.TEST_DB_NAME} TEMPLATE umyfind_template`);
    await client.end();
  });
  afterAll(() => require('../../src/models').sequelize.close());
}

const app = () => require('../../src/app');
let counter = 0;

const newStudent = (extra = {}) => {
  counter += 1;
  return {
    fullName: `Student ${counter}`, nim: String(20240140000 + counter), email: `student${counter}@mail.umy.ac.id`,
    phone: '081234567890', password: PASSWORD, ...extra,
  };
};

// Sends requests as one user: as(session).get('/api/...')
function as(session) {
  const send = (method) => (url) => request(app())[method](url).set('Authorization', `Bearer ${session.accessToken}`);
  return { get: send('get'), post: send('post'), put: send('put'), patch: send('patch'), delete: send('delete') };
}

async function login(email, password = PASSWORD) {
  const res = await request(app()).post('/api/auth/login').send({ email, password });
  if (res.status !== 200) throw new Error(`Login failed: ${JSON.stringify(res.body)}`);
  return res.body.data;
}

const loginAdmin = () => login('admin@umyfind.ac.id', 'Admin12345');

async function createStudent(extra) {
  const data = newStudent(extra);
  await request(app()).post('/api/auth/register').send(data).expect(201);
  return login(data.email);
}

async function categoryId(session, name) {
  const res = await as(session).get('/api/categories').query({ q: name });
  return res.body.data.categories[0].id;
}

async function postReport(session, fields = {}, { photo = fields.type === 'FOUND' } = {}) {
  const form = {
    type: 'LOST', title: 'Black leather wallet', location: 'Library', eventDate: '2026-01-15',
    categoryId: await categoryId(session, 'Others'), ...fields,
  };
  if (form.type === 'FOUND' && form.storageLocation === undefined) form.storageLocation = 'Security post';
  const req = as(session).post('/api/reports');
  Object.entries(form).forEach(([key, value]) => req.field(key, String(value)));
  if (photo) req.attach('photo', PNG, 'photo.png');
  return req;
}

const createReport = async (session, fields) => {
  const res = await postReport(session, fields);
  if (res.status !== 201) throw new Error(`Report failed: ${JSON.stringify(res.body)}`);
  return res.body.data.report;
};

const CLAIM = { proofDescription: 'My student card is in the inner pocket', contactPhone: '081234567890' };
const postClaim = (session, reportId, fields = CLAIM) => as(session).post(`/api/reports/${reportId}/claims`).send(fields);
const createClaim = async (session, reportId) => {
  const res = await postClaim(session, reportId);
  if (res.status !== 201) throw new Error(`Claim failed: ${JSON.stringify(res.body)}`);
  return res.body.data.claim;
};

module.exports = {
  PNG, PASSWORD, CLAIM, app, as, useDatabase, newStudent, login, loginAdmin, createStudent, categoryId,
  postReport, createReport, postClaim, createClaim,
};
