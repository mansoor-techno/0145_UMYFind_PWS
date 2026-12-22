// A real PostgreSQL server in .localdb/, for development without internet.
// Run "npm run db:local", then use the printed DATABASE_URL. Stop with Ctrl+C.
const fs = require('fs');
const path = require('path');

const PORT = 5433;

async function main() {
  const { default: EmbeddedPostgres } = await import('embedded-postgres');
  const databaseDir = path.join(__dirname, '..', '.localdb');
  const pg = new EmbeddedPostgres({
    databaseDir, user: 'postgres', password: 'postgres', port: PORT, persistent: true,
    initdbFlags: ['--encoding=UTF8', '--locale=C'], onLog: () => {},
  });
  const isNew = !fs.existsSync(path.join(databaseDir, 'PG_VERSION'));
  if (isNew) await pg.initialise();
  await pg.start();
  if (isNew) await pg.createDatabase('umyfind');
  console.log(`DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:${PORT}/umyfind`);
  process.on('SIGINT', () => pg.stop().then(() => process.exit(0)));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
