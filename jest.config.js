module.exports = {
  testEnvironment: 'node',
  globalSetup: '<rootDir>/tests/setup/global-setup.js',
  globalTeardown: '<rootDir>/tests/setup/global-teardown.js',
  setupFiles: ['<rootDir>/tests/setup/env.js'],
  testMatch: ['<rootDir>/tests/**/*.test.js'],
  collectCoverageFrom: ['src/**/*.js', 'gateway/app.js', '!src/server.js', '!src/config/sequelize-cli.js'],
  maxWorkers: 3,
  testTimeout: 30000,
};
