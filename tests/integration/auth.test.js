const request = require('supertest');
const { app, as, useDatabase, newStudent, login, loginAdmin, createStudent, PASSWORD } = require('../setup/helpers');
const { User, RefreshToken } = require('../../src/models');

useDatabase();
const post = (url, body) => request(app()).post(url).send(body);

describe('register', () => {
  test('creates a student, hashes the password and never returns it', async () => {
    const data = newStudent({ role: 'ADMIN' });
    const res = await post('/api/auth/register', data);
    expect(res.status).toBe(201);
    expect(res.body.data.user).toMatchObject({ email: data.email, role: 'STUDENT' });
    expect(JSON.stringify(res.body)).not.toMatch(/password/i);
    const stored = await User.findOne({ where: { email: data.email } });
    expect(stored.passwordHash).toMatch(/^\$2b\$10\$/);
  });

  test('refuses a duplicate email or NIM with 409', async () => {
    const data = newStudent();
    await post('/api/auth/register', data).expect(201);
    const res = await post('/api/auth/register', { ...data, email: data.email.toUpperCase() });
    expect(res.status).toBe(409);
    expect(Object.keys(res.body.errors)).toEqual(['email', 'nim']);
  });

  test('two identical requests at once create one account', async () => {
    const data = newStudent();
    const statuses = (await Promise.all([1, 2].map(() => post('/api/auth/register', data)))).map((r) => r.status);
    expect(statuses.sort()).toEqual([201, 409]);
  });

  test('returns field errors with 400', async () => {
    const res = await post('/api/auth/register', {});
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ success: false, errors: { email: 'Email is required' } });
  });

  test('answers 400 to broken JSON', async () => {
    const res = await request(app()).post('/api/auth/login').type('json').send('{"email":');
    expect(res.status).toBe(400);
  });
});

describe('login and tokens', () => {
  test('wrong password and unknown email get the same answer', async () => {
    const student = await createStudent();
    const wrong = await post('/api/auth/login', { email: student.user.email, password: 'Wrong1234' });
    const unknown = await post('/api/auth/login', { email: 'nobody@umy.ac.id', password: 'Wrong1234' });
    expect([wrong.status, unknown.status]).toEqual([401, 401]);
    expect(wrong.body).toEqual(unknown.body);
  });

  test('the access token opens /me and a missing token does not', async () => {
    const student = await createStudent();
    const res = await as(student).get('/api/auth/me');
    expect(res.body.data.user.id).toBe(student.user.id);
    await request(app()).get('/api/auth/me').expect(401);
  });

  test('refresh gives a new pair and the old token stops working', async () => {
    const { refreshToken } = await createStudent();
    const res = await post('/api/auth/refresh', { refreshToken });
    expect(res.status).toBe(200);
    expect(res.body.data.refreshToken).not.toBe(refreshToken);
    await post('/api/auth/refresh', { refreshToken }).expect(401);
    await post('/api/auth/refresh', { refreshToken: res.body.data.refreshToken }).expect(200);
  });

  test('one refresh token cannot be used twice at the same moment', async () => {
    const { refreshToken } = await createStudent();
    const statuses = (await Promise.all([1, 2, 3].map(() => post('/api/auth/refresh', { refreshToken })))).map((r) => r.status);
    expect(statuses.sort()).toEqual([200, 401, 401]);
  });

  test('an expired refresh token is refused', async () => {
    const student = await createStudent();
    await RefreshToken.update({ expiresAt: new Date(Date.now() - 1000) }, { where: { userId: student.user.id } });
    await post('/api/auth/refresh', { refreshToken: student.refreshToken }).expect(401);
  });

  test('only the hash of a refresh token is stored', async () => {
    const student = await createStudent();
    const row = await RefreshToken.findOne({ where: { userId: student.user.id } });
    expect(row.tokenHash).toHaveLength(64);
    expect(student.refreshToken).not.toContain(row.tokenHash);
  });

  test('logout revokes the refresh token', async () => {
    const student = await createStudent();
    await as(student).post('/api/auth/logout').send({ refreshToken: student.refreshToken }).expect(200);
    await post('/api/auth/refresh', { refreshToken: student.refreshToken }).expect(401);
  });
});

describe('password change (USR-6)', () => {
  const url = '/api/users/me/password';
  test('needs the current password', async () => {
    const student = await createStudent();
    const res = await as(student).put(url).send({ currentPassword: 'Wrong1234', newPassword: 'Baru12345' });
    expect(res.status).toBe(400);
    expect(res.body.errors).toHaveProperty('currentPassword');
  });

  test('ends every old session and continues with new tokens', async () => {
    const student = await createStudent();
    const phone = await login(student.user.email);
    const res = await as(student).put(url).send({ currentPassword: PASSWORD, newPassword: 'Baru12345' });
    expect(res.status).toBe(200);
    await post('/api/auth/refresh', { refreshToken: phone.refreshToken }).expect(401);
    await post('/api/auth/refresh', { refreshToken: student.refreshToken }).expect(401);
    await post('/api/auth/refresh', { refreshToken: res.body.data.refreshToken }).expect(200);
    await login(student.user.email, 'Baru12345');
  });
});

test('a deactivated student cannot log in or refresh (AUTH-9)', async () => {
  const [admin, student] = [await loginAdmin(), await createStudent()];
  const { id, fullName, nim, email } = student.user;
  await as(admin).put(`/api/users/${id}`).send({ fullName, nim, email, isActive: false }).expect(200);
  const res = await post('/api/auth/login', { email, password: PASSWORD });
  expect(res.status).toBe(403);
  expect(res.body.message).toBe('Account deactivated');
  await post('/api/auth/refresh', { refreshToken: student.refreshToken }).expect(401);
});

test('login is limited after 10 failed attempts (SEC-7)', async () => {
  const attempt = () => post('/api/auth/login', { email: 'x@umy.ac.id', password: 'x' }).set('X-Forwarded-For', '203.0.113.9');
  for (let i = 0; i < 10; i += 1) await attempt().expect(401);
  await attempt().expect(429);
});
