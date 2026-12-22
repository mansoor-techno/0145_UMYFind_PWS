const app = require('./app');
const env = require('./config/env');
const { sequelize } = require('./models');

async function start() {
  try {
    await sequelize.authenticate();
    console.log('Connected to PostgreSQL');
  } catch (err) {
    console.error('Cannot connect to PostgreSQL:', err.message);
    console.error('Check DATABASE_URL in .env.');
    process.exit(1);
  }
  const server = app.listen(env.port, env.host, () => {
    console.log(`UMYFind API running on http://${env.host}:${env.port}`);
  });

  // PM2 sends SIGINT on restart: finish open requests, then close the database pool.
  const stop = () => server.close(() => sequelize.close().then(() => process.exit(0)));
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

start();
