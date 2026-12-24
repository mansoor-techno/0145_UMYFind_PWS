// Runs before each test file. Real settings from .env are never used in tests.
const crypto = require('crypto');

process.env.JWT_SECRET = 'test-secret';
process.env.ACCESS_TOKEN_TTL = '15m';
process.env.REFRESH_TOKEN_DAYS = '7';
process.env.GEMINI_API_KEY = 'test-key';
process.env.GEMINI_MODELS = 'first-model,second-model';
process.env.TRUST_PROXY = 'loopback';
process.env.TEST_DB_NAME = `test_${crypto.randomBytes(6).toString('hex')}`;
process.env.DATABASE_URL = `${process.env.TEST_PG_URL}/${process.env.TEST_DB_NAME}`;
