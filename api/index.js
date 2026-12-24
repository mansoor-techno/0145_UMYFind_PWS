// Vercel entry point: the gateway with the API in the same function.
const { createGateway } = require('../gateway/app');
const api = require('../src/app');

module.exports = createGateway({ api });
