const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const request = require('supertest');
const { app, useDatabase, createStudent, PNG } = require('../setup/helpers');
const { createGateway } = require('../../gateway/app');

useDatabase();
let student; let api; let apiUrl; let webDir;
beforeAll(async () => {
  student = await createStudent();
  api = http.createServer(app());
  await new Promise((resolve) => { api.listen(0, '127.0.0.1', resolve); });
  apiUrl = `http://127.0.0.1:${api.address().port}`;
  webDir = fs.mkdtempSync(path.join(os.tmpdir(), 'umyfind-web-'));
  fs.writeFileSync(path.join(webDir, 'index.html'), '<title>UMYFind</title>');
});
afterAll(() => {
  fs.rmSync(webDir, { recursive: true });
  return new Promise((resolve) => { api.close(resolve); });
});

const bearer = () => `Bearer ${student.accessToken}`;

describe.each(['proxy', 'in-process'])('%s mode', (mode) => {
  const gateway = (options) => createGateway({ apiUrl, webDir, ...(mode === 'in-process' && { api: app() }), ...options });

  test('forwards public requests and JSON bodies', async () => {
    await request(gateway()).get('/api/health').expect(200);
    const res = await request(gateway()).post('/api/auth/login').send({ email: student.user.email, password: 'Rahasia123' });
    expect(res.status).toBe(200);
  });

  test('forwards authorized requests and uploads', async () => {
    const res = await request(gateway()).post('/api/reports').set('Authorization', bearer())
      .field({ type: 'LOST', title: 'Through gateway', location: 'Lab', eventDate: '2026-01-15', categoryId: 8 })
      .attach('photo', PNG, 'p.png');
    expect(res.status).toBe(201);
    await request(gateway()).get(res.body.data.report.photoUrl).expect(200);
  });

  test('serves the documentation and the website', async () => {
    expect((await request(gateway()).get('/api-docs/')).text).toContain('swagger-ui');
    expect((await request(gateway()).get('/reports/5')).text).toContain('<title>UMYFind</title>');
  });

  test('limits requests per IP', async () => {
    const limited = gateway({ rateLimitPerMinute: 3 });
    const from = (ip) => request(limited).get('/api/health').set('X-Forwarded-For', ip);
    for (let i = 0; i < 3; i += 1) await from('203.0.113.1').expect(200);
    const res = await from('203.0.113.1');
    expect(res.status).toBe(429);
    expect(res.body.success).toBe(false);
    await from('203.0.113.2').expect(200);
  });
});

test('stops requests without a valid token before they reach the API', async () => {
  const reached = jest.fn((req, res) => res.json({}));
  const gateway = createGateway({ api: reached, webDir });
  for (const url of ['/api/reports', '/api/reports/', '/API/reports', '/api/admin/stats', '/api/auth/me']) {
    await request(gateway).get(url).expect(401);
  }
  await request(gateway).get('/api/reports').set('Authorization', 'Bearer fake').expect(401);
  expect(reached).not.toHaveBeenCalled();
  await request(gateway).get('/api/reports').set('Authorization', bearer()).expect(200);
  expect(reached).toHaveBeenCalledTimes(1);
});

test('answers 502 when the API is down', async () => {
  const log = jest.spyOn(console, 'error').mockImplementation(() => {});
  const res = await request(createGateway({ apiUrl: 'http://127.0.0.1:9', webDir })).get('/api/health');
  expect(res.status).toBe(502);
  expect(res.body.success).toBe(false);
  log.mockRestore();
});
