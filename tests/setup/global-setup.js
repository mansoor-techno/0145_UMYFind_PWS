// Starts a temporary PostgreSQL server and prepares one template database with the
// real migrations and seed. Each integration test file works on its own copy of it.
const { execFileSync } = require('child_process');
const fs = require('fs');
const net = require('net');
const os = require('os');
const path = require('path');

const freePort = () => new Promise((resolve) => {
  const server = net.createServer().listen(0, '127.0.0.1', () => {
    const { port } = server.address();
    server.close(() => resolve(port));
  });
});

module.exports = async () => {
  const { default: EmbeddedPostgres } = await import('embedded-postgres');
  const port = await freePort();
  const databaseDir = fs.mkdtempSync(path.join(os.tmpdir(), 'umyfind-test-'));
  const pg = new EmbeddedPostgres({
    databaseDir, user: 'postgres', password: 'postgres', port, persistent: false,
    initdbFlags: ['--encoding=UTF8', '--locale=C'], onLog: () => {},
  });
  await pg.initialise();
  await pg.start();
  await pg.createDatabase('umyfind_template');

  process.env.TEST_PG_URL = `postgresql://postgres:postgres@127.0.0.1:${port}`;
  const cli = path.join(__dirname, '..', '..', 'node_modules', 'sequelize-cli', 'lib', 'sequelize');
  const env = {
    ...process.env,
    DATABASE_URL: `${process.env.TEST_PG_URL}/umyfind_template`,
    JWT_SECRET: 'test-secret',
    ADMIN_PASSWORD: 'Admin12345',
  };
  for (const command of ['db:migrate', 'db:seed:all']) {
    execFileSync(process.execPath, [cli, command], { env, stdio: 'pipe', cwd: path.join(__dirname, '..', '..') });
  }
  globalThis.testPostgres = pg;
};
