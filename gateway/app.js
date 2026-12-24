const fs = require('fs');
const path = require('path');
const express = require('express');
const compression = require('compression');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { createProxyMiddleware } = require('http-proxy-middleware');
const env = require('../src/config/env');
const { requireAuth } = require('../src/middleware/auth');
const { notFound, errorHandler } = require('../src/middleware/error');

const WEB_DIR = path.join(__dirname, '..', 'web', 'dist');

// Everything else under /api needs a valid access token.
const PUBLIC_API = new Set(['/api/health', '/api/auth/login', '/api/auth/register', '/api/auth/refresh']);
const API_PATHS = ['/api', '/uploads', '/api-docs', '/api-docs.json'];

const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      imgSrc: ["'self'", 'data:', 'blob:'],
      connectSrc: ["'self'", 'data:'],
      upgradeInsecureRequests: null, // local development uses plain HTTP
    },
  },
});

function checkAuthorization(req, res, next) {
  const url = req.path.toLowerCase().replace(/\/+$/, '');
  if (req.method === 'OPTIONS' || !url.startsWith('/api/') || PUBLIC_API.has(url)) return next();
  return requireAuth(req, res, next);
}

function proxyTo(target) {
  return createProxyMiddleware({
    target,
    xfwd: true, // tells the API the real client address
    proxyTimeout: 30000,
    on: {
      error: (err, req, res) => {
        console.error('API not reachable:', err.message);
        if (res.headersSent || !res.status) return res.destroy();
        return res.status(502).json({ success: false, message: 'The service is not available right now' });
      },
    },
  });
}

/**
 * The single entry point for clients. It limits requests per IP, checks the JWT and
 * sends each request to the right service: the API, or the website's files.
 *
 * api: the Express app itself (Vercel, one process). Without it, requests are
 * proxied to apiUrl, the private address of the API.
 */
function createGateway({ api, apiUrl = env.apiUrl, rateLimitPerMinute = env.rateLimitPerMinute, webDir = WEB_DIR } = {}) {
  const gateway = express();
  gateway.disable('x-powered-by');
  gateway.set('trust proxy', env.trustProxy);
  gateway.use(securityHeaders);
  gateway.use(compression());

  gateway.get('/gateway/health', (req, res) => {
    res.json({ success: true, message: 'UMYFind gateway is running', data: null });
  });

  const limiter = rateLimit({
    windowMs: 60 * 1000,
    limit: rateLimitPerMinute,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests. Please wait a minute.' },
  });
  gateway.use('/api', limiter);
  gateway.use(checkAuthorization);

  const upstream = api || proxyTo(apiUrl);
  gateway.use((req, res, next) => {
    const isApi = API_PATHS.some((prefix) => req.path === prefix || req.path.startsWith(`${prefix}/`));
    return isApi ? upstream(req, res, next) : next();
  });

  if (fs.existsSync(webDir)) {
    gateway.use('/assets', express.static(path.join(webDir, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }));
    gateway.use(express.static(webDir));
    // The website handles its own addresses, such as /reports/5.
    gateway.get('*', (req, res) => res.sendFile(path.join(webDir, 'index.html')));
  }

  gateway.use(notFound);
  gateway.use(errorHandler);
  return gateway;
}

module.exports = { createGateway };
