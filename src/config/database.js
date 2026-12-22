const pg = require('pg');
const { required } = require('./env');

// Cloud databases such as Neon need TLS; a database on this machine does not.
function databaseOptions() {
  const url = new URL(required('DATABASE_URL'));
  const isLocal = ['localhost', '127.0.0.1', '::1'].includes(url.hostname);
  url.search = ''; // sslmode and channel_binding are replaced by dialectOptions
  return {
    url: url.toString(),
    options: {
      dialect: 'postgres',
      dialectModule: pg, // lets Vercel include the driver in its bundle
      logging: false,
      dialectOptions: isLocal ? {} : { ssl: { require: true, rejectUnauthorized: true } },
      pool: { max: 5, min: 0, idle: 10000, acquire: 30000 },
      define: { underscored: true, timestamps: true },
    },
  };
}

module.exports = { databaseOptions };
