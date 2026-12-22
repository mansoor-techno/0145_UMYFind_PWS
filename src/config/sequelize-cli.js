// Read by sequelize-cli (see .sequelizerc). Same connection as the API.
const { databaseOptions } = require('./database');

const { url, options } = databaseOptions();
const config = { url, ...options, seederStorage: 'sequelize' };

module.exports = { development: config, test: config, production: config };
