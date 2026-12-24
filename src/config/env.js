require('dotenv').config({ quiet: true });

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}. Copy .env.example to .env and fill it in.`);
  return value;
}

// "1" -> 1 (number of proxies), "loopback,10.0.0.0/8" -> list of trusted addresses
function trustProxy(value) {
  if (!value) return ['loopback'];
  return /^\d+$/.test(value) ? Number(value) : value.split(',').map((s) => s.trim());
}

module.exports = {
  required,
  host: process.env.HOST || '127.0.0.1',
  port: Number(process.env.PORT || 3000),
  gatewayHost: process.env.GATEWAY_HOST || '127.0.0.1',
  gatewayPort: Number(process.env.GATEWAY_PORT || 4000),
  apiUrl: process.env.API_URL || 'http://127.0.0.1:3000',
  rateLimitPerMinute: Number(process.env.RATE_LIMIT_PER_MINUTE || 120),
  trustProxy: trustProxy(process.env.TRUST_PROXY),
  jwtSecret: required('JWT_SECRET'),
  accessTokenTtl: process.env.ACCESS_TOKEN_TTL || '15m',
  refreshTokenDays: Number(process.env.REFRESH_TOKEN_DAYS || 7),
  // Optional: without a key only the AI helper is off
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  // The second model answers when the first one is busy
  geminiModels: (process.env.GEMINI_MODELS || 'gemini-3.5-flash-lite,gemini-3.1-flash-lite').split(','),
};
