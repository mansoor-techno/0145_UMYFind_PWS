const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const swaggerUi = require('swagger-ui-express');
const env = require('./config/env');
const openapi = require('./docs/openapi');
const files = require('./controllers/files.controller');
const { asyncHandler, ok } = require('./utils/response');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();

app.set('trust proxy', env.trustProxy);
app.use(helmet({ contentSecurityPolicy: false })); // the gateway sets the page policy
app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => ok(res, null, 'UMYFind API is running'));
app.get('/api-docs.json', (req, res) => res.json(openapi));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapi, { customSiteTitle: 'UMYFind API' }));
app.get('/uploads/:name', asyncHandler(files.download));

app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/categories', require('./routes/categories.routes'));
app.use('/api/reports', require('./routes/reports.routes'));
app.use('/api/claims', require('./routes/claims.routes'));
app.use('/api/saved-items', require('./routes/saved-items.routes'));
app.use('/api/users', require('./routes/users.routes'));
app.use('/api/admin', require('./routes/admin.routes'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
