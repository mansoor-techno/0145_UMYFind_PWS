const env = require('../src/config/env');
const { createGateway } = require('./app');

const server = createGateway().listen(env.gatewayPort, env.gatewayHost, () => {
  console.log(`UMYFind gateway on http://${env.gatewayHost}:${env.gatewayPort} -> ${env.apiUrl}`);
});

const stop = () => server.close(() => process.exit(0));
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
