// OpenAPI 3 description of every endpoint, shown at /api-docs.
// tests/unit/openapi.test.js fails when a route is missing here.
const { CATEGORY_ICONS, CLAIM_STATUSES, REPORT_STATUSES, REPORT_TYPES } = require('../utils/validators');

const string = (example, extra = {}) => ({ type: 'string', example, ...extra });
const integer = (example) => ({ type: 'integer', example });
const boolean = (example) => ({ type: 'boolean', example });
const nullable = (schema) => ({ ...schema, nullable: true });
const oneOf = (values) => ({ type: 'string', enum: values, example: values[0] });
const list = (items) => ({ type: 'array', items });
const object = (properties, required) => ({ type: 'object', properties, ...(required && { required }) });
const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const dateTime = { type: 'string', format: 'date-time' };
const date = { type: 'string', format: 'date', example: '2026-12-20' };

const customField = object({
  key: string('brand'), label: string('Brand'), type: oneOf(['text', 'number']), required: boolean(false),
});
const reportSummary = object({
  id: integer(1), title: string('Black leather wallet'), type: oneOf(REPORT_TYPES), status: oneOf(REPORT_STATUSES),
  photoUrl: nullable(string('/uploads/abc.jpg')), location: string('Library, 2nd floor'), eventDate: date,
  categoryName: string('Wallets and Cards'), categoryIcon: string('wallet'),
});

const schemas = {
  Error: object({
    success: boolean(false),
    message: string('Please check the form'),
    errors: { type: 'object', additionalProperties: { type: 'string' }, example: { email: 'Email is required' } },
  }),
  User: object({
    id: integer(2), fullName: string('Siti Aminah'), nim: nullable(string('20240140001')),
    email: string('siti@mail.umy.ac.id'), phone: nullable(string('081234567890')), role: oneOf(['STUDENT', 'ADMIN']),
    isActive: boolean(true), createdAt: dateTime, reportCount: integer(3), claimCount: integer(1),
  }),
  Session: object({ accessToken: string('eyJhbGciOi...'), refreshToken: string('9f8c...'), user: ref('User') }),
  Tokens: object({ accessToken: string('eyJhbGciOi...'), refreshToken: string('9f8c...') }),
  Category: object({
    id: integer(1), name: string('Electronics'), icon: oneOf(CATEGORY_ICONS), customFields: list(customField),
    reportCount: integer(4), createdAt: dateTime, updatedAt: dateTime,
  }),
  Report: object({
    id: integer(1), type: oneOf(REPORT_TYPES), title: string('Black leather wallet'),
    description: nullable(string('Has a student card inside')), location: string('Library, 2nd floor'), eventDate: date,
    storageLocation: nullable(string('Security post, AR Fachruddin')), photoUrl: nullable(string('/uploads/abc.jpg')),
    attributes: { type: 'object', additionalProperties: { type: 'string' }, example: { color: 'Black' } },
    showContact: boolean(false), status: oneOf(REPORT_STATUSES), createdAt: dateTime, updatedAt: dateTime,
    category: object({ id: integer(2), name: string('Wallets and Cards'), icon: string('wallet'), customFields: list(customField) }),
    reporter: object({ id: integer(2), fullName: string('Siti Aminah'), phone: nullable(string('081234567890')) }),
    claimCount: integer(1), approvedClaimCount: integer(0), isOwner: boolean(false),
  }),
  Suggestion: object({
    title: string('Black leather wallet'), categoryId: nullable(integer(2)), description: string('Black wallet with a silver zip'),
    attributes: { type: 'object', additionalProperties: { type: 'string' }, example: { color: 'Black' } },
  }),
  AssistantAnswer: object({
    reply: string('Please check this change and confirm it.'),
    action: nullable(object({
      label: string('Close report'), message: string('Report #5 "Blue umbrella" (now OPEN) will be closed.'), danger: boolean(false),
      method: oneOf(['PATCH', 'PUT', 'POST', 'DELETE']), path: string('/api/reports/5/status'),
      body: nullable({ type: 'object', example: { status: 'CLOSED' } }),
    })),
  }),
  Claim: object({
    id: integer(1), status: oneOf(CLAIM_STATUSES), proofDescription: string('My student card is in the inner pocket'),
    proofPhotoUrl: nullable(string('/uploads/def.jpg')), contactPhone: string('081234567890'),
    adminNote: nullable(string('Card name matches')), reviewedAt: nullable(dateTime), createdAt: dateTime,
    updatedAt: dateTime, pickupLocation: nullable(string('Security post, AR Fachruddin')), report: reportSummary,
    claimant: object({ id: integer(3), fullName: string('Budi Santoso'), nim: string('20240140002') }),
    reviewerName: nullable(string('UMYFind Admin')), isOwner: boolean(true),
  }),
  SavedItem: object({
    id: integer(1), note: string('Looks like mine, ask tomorrow'), savedAt: dateTime, updatedAt: dateTime, report: reportSummary,
  }),
  Stats: object({
    totalReports: integer(24), openLost: integer(9), openFound: integer(7), pendingClaims: integer(3),
    returnedThisMonth: integer(5), totalStudents: integer(40), newestReports: list(ref('Report')),
  }),
};

const registerBody = object({
  fullName: string('Siti Aminah'), nim: string('20240140001'), email: string('siti@mail.umy.ac.id'),
  phone: string('081234567890'), password: string('Rahasia123', { minLength: 8 }),
}, ['fullName', 'nim', 'email', 'password']);
const studentBody = object({
  fullName: string('Siti Aminah'), nim: string('20240140001'), email: string('siti@mail.umy.ac.id'),
  phone: string('081234567890'), isActive: boolean(true),
}, ['fullName', 'nim', 'email']);
const refreshBody = object({ refreshToken: string('9f8c...') }, ['refreshToken']);
const categoryBody = object({
  name: string('Sports equipment', { minLength: 3, maxLength: 40 }), icon: oneOf(CATEGORY_ICONS),
  customFields: {
    ...list(object({ label: string('Brand'), type: oneOf(['text', 'number']), required: boolean(false) }, ['label', 'type'])),
    maxItems: 5,
  },
}, ['name', 'icon']);
const reportBody = object({
  type: oneOf(REPORT_TYPES), title: string('Black leather wallet', { minLength: 5, maxLength: 100 }), categoryId: integer(2),
  description: string('Has a student card inside', { maxLength: 500 }), location: string('Library, 2nd floor'), eventDate: date,
  storageLocation: string('Security post, AR Fachruddin', { description: 'Required for FOUND' }),
  attributes: string('{"color":"Black"}', { description: "JSON text with the category's extra fields" }),
  showContact: boolean(false),
  photo: { type: 'string', format: 'binary', description: 'JPG or PNG, up to 4 MB. Required for FOUND.' },
}, ['type', 'title', 'categoryId', 'location', 'eventDate']);
const claimProperties = {
  proofDescription: string('My student card is in the inner pocket', { minLength: 20, maxLength: 500 }),
  contactPhone: string('081234567890'),
  photo: { type: 'string', format: 'binary', description: 'Optional proof photo, JPG or PNG, up to 4 MB' },
};
const claimBody = object(claimProperties, ['proofDescription', 'contactPhone']);
const claimUpdateBody = object({ ...claimProperties, removePhoto: boolean(false) }, ['proofDescription', 'contactPhone']);

const query = (name, schema, description) => ({ name, in: 'query', schema, description });
const search = (description) => query('q', { type: 'string' }, description);
const page = query('page', { type: 'integer', minimum: 1, default: 1 }, '20 results per page');
const reportFilters = [
  search('Matches title, description or location'),
  query('type', oneOf(REPORT_TYPES)), query('status', oneOf(REPORT_STATUSES)),
  query('categoryId', { type: 'integer' }), query('from', date), query('to', date), page,
];
const claimFilters = (text) => [search(text), query('status', oneOf(CLAIM_STATUSES)), page];
const paged = (key, name) => object({ [key]: list(ref(name)), page: integer(1), total: integer(1), hasMore: boolean(false) });
const one = (key, name) => object({ [key]: ref(name) });

const ERRORS = {
  400: 'Validation failed', 401: 'Missing, invalid or expired token', 403: 'Wrong role or not the owner',
  404: 'Not found', 409: 'Conflict with the current data', 413: 'Upload too large', 422: 'The photo shows no clear item', 429: 'Too many requests',
  503: 'The AI helper is not available',
};
const errorResponse = (status) => ({
  description: ERRORS[status], content: { 'application/json': { schema: ref('Error') } },
});

/**
 * One endpoint. body: JSON schema; form: multipart schema; data: schema of "data" in the response.
 * Endpoints need a Bearer token unless isPublic is true.
 */
function endpoint(tag, summary, { status = 200, data, body, form, params = [], errors = [], isPublic = false } = {}) {
  const codes = [...new Set([...errors, ...(isPublic ? [] : [401]), ...(body || form ? [400] : []), 429])].sort();
  const requestSchema = body || form;
  return {
    tags: [tag],
    summary,
    ...(isPublic && { security: [] }),
    ...(params.length && { parameters: params }),
    ...(requestSchema && {
      requestBody: { required: true, content: { [form ? 'multipart/form-data' : 'application/json']: { schema: requestSchema } } },
    }),
    responses: {
      [status]: {
        description: 'Success',
        content: {
          'application/json': {
            schema: object({ success: boolean(true), message: string('OK'), data: data || { nullable: true, example: null } }),
          },
        },
      },
      ...Object.fromEntries(codes.map((code) => [code, errorResponse(code)])),
    },
  };
}

const id = { name: 'id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 } };
const withId = (operations) => ({ parameters: [id], ...operations });

const paths = {
  '/api/health': { get: endpoint('System', 'Check that the API is running', { isPublic: true }) },

  '/api/auth/register': {
    post: endpoint('Auth', 'Register a student account', {
      isPublic: true, status: 201, body: registerBody, data: one('user', 'User'), errors: [409],
    }),
  },
  '/api/auth/login': {
    post: endpoint('Auth', 'Log in and receive an access token (15 minutes) and a refresh token (7 days)', {
      isPublic: true, body: object({ email: string('siti@mail.umy.ac.id'), password: string('Rahasia123') }, ['email', 'password']),
      data: ref('Session'), errors: [401, 403],
    }),
  },
  '/api/auth/refresh': {
    post: endpoint('Auth', 'Exchange a refresh token for a new pair. The old one stops working.', {
      isPublic: true, body: refreshBody, data: ref('Session'), errors: [401],
    }),
  },
  '/api/auth/logout': { post: endpoint('Auth', 'Log out and revoke the refresh token', { body: refreshBody }) },
  '/api/auth/me': { get: endpoint('Auth', 'The logged-in user', { data: one('user', 'User'), errors: [404] }) },

  '/api/reports': {
    get: endpoint('Reports', 'List and search reports', { params: reportFilters, data: paged('reports', 'Report') }),
    post: endpoint('Reports', 'Create a lost or found report', {
      status: 201, form: reportBody, data: one('report', 'Report'), errors: [413],
    }),
  },
  '/api/reports/suggest': {
    post: endpoint('Reports', 'Suggest title, category and description from a photo with AI. Nothing is saved.', {
      form: object({ photo: { type: 'string', format: 'binary', description: 'JPG or PNG, up to 4 MB' } }, ['photo']),
      data: object({ suggestion: ref('Suggestion') }), errors: [413, 422, 503],
    }),
  },
  '/api/reports/mine': {
    get: endpoint('Reports', "The logged-in user's own reports", { params: reportFilters, data: paged('reports', 'Report') }),
  },
  '/api/reports/{id}': withId({
    get: endpoint('Reports', 'One report', { data: one('report', 'Report'), errors: [404] }),
    put: endpoint('Reports', 'Edit a report (owner while OPEN, or admin)', {
      form: reportBody, data: one('report', 'Report'), errors: [403, 404, 409, 413],
    }),
    delete: endpoint('Reports', 'Delete a report and its claims (owner, or admin)', { errors: [403, 404, 409] }),
  }),
  '/api/reports/{id}/status': withId({
    patch: endpoint('Reports', 'Change the status (admin): OPEN to CLOSED, CLOSED to OPEN, CLAIMED to RETURNED', {
      body: object({ status: oneOf(['CLOSED', 'OPEN', 'RETURNED']) }, ['status']),
      data: one('report', 'Report'), errors: [403, 404, 409],
    }),
  }),
  '/api/reports/{id}/claims': withId({
    post: endpoint('Claims', 'Claim a found item (student)', {
      status: 201, form: claimBody, data: one('claim', 'Claim'), errors: [403, 404, 409, 413],
    }),
  }),

  '/api/claims': {
    get: endpoint('Claims', 'List and search all claims (admin)', {
      params: [...claimFilters('Matches student name, NIM or report title'), query('reportId', { type: 'integer' })],
      data: paged('claims', 'Claim'), errors: [403],
    }),
  },
  '/api/claims/mine': {
    get: endpoint('Claims', "The student's own claims", {
      params: claimFilters('Matches the report title'), data: paged('claims', 'Claim'), errors: [403],
    }),
  },
  '/api/claims/{id}': withId({
    get: endpoint('Claims', 'One claim (claimant or admin)', { data: one('claim', 'Claim'), errors: [404] }),
    put: endpoint('Claims', 'Edit a PENDING claim (claimant)', {
      form: claimUpdateBody, data: one('claim', 'Claim'), errors: [403, 404, 409, 413],
    }),
    delete: endpoint('Claims', 'Cancel a PENDING claim (claimant)', { errors: [403, 404, 409] }),
  }),
  '/api/claims/{id}/review': withId({
    patch: endpoint('Claims', 'Approve or reject a claim (admin). Approving rejects the other pending claims.', {
      body: object({ decision: oneOf(['APPROVED', 'REJECTED']), note: string('Card name matches', { description: 'Required when rejecting' }) }, ['decision']),
      data: one('claim', 'Claim'), errors: [403, 404, 409],
    }),
  }),

  '/api/saved-items': {
    get: endpoint('Saved items', "List and search the student's saved items", {
      params: [search('Matches title, note or location'), query('reportId', { type: 'integer' }), page],
      data: paged('savedItems', 'SavedItem'), errors: [403],
    }),
    post: endpoint('Saved items', 'Save a report', {
      status: 201, body: object({ reportId: integer(1), note: string('', { maxLength: 200 }) }, ['reportId']),
      data: one('savedItem', 'SavedItem'), errors: [403, 404, 409],
    }),
    delete: endpoint('Saved items', 'Remove every saved item', { errors: [403] }),
  },
  '/api/saved-items/{id}': withId({
    get: endpoint('Saved items', 'One saved item', { data: one('savedItem', 'SavedItem'), errors: [403, 404] }),
    put: endpoint('Saved items', 'Edit the personal note', {
      body: object({ note: string('Ask again on Monday', { maxLength: 200 }) }, ['note']),
      data: one('savedItem', 'SavedItem'), errors: [403, 404],
    }),
    delete: endpoint('Saved items', 'Remove a saved item', { errors: [403, 404] }),
  }),

  '/api/categories': {
    get: endpoint('Categories', 'List and search categories', {
      params: [search('Matches the name')], data: object({ categories: list(ref('Category')) }),
    }),
    post: endpoint('Categories', 'Create a category (admin)', {
      status: 201, body: categoryBody, data: one('category', 'Category'), errors: [403, 409],
    }),
  },
  '/api/categories/{id}': withId({
    get: endpoint('Categories', 'One category', { data: one('category', 'Category'), errors: [404] }),
    put: endpoint('Categories', 'Edit a category (admin)', {
      body: categoryBody, data: one('category', 'Category'), errors: [403, 404, 409],
    }),
    delete: endpoint('Categories', 'Delete an unused category (admin)', { errors: [403, 404, 409] }),
  }),

  '/api/users': {
    get: endpoint('Users', 'List and search students (admin)', {
      params: [search('Matches name, NIM or email'), query('active', { type: 'boolean' }), page],
      data: paged('users', 'User'), errors: [403],
    }),
    post: endpoint('Users', 'Add a student (admin)', {
      status: 201, body: registerBody, data: one('user', 'User'), errors: [403, 409],
    }),
  },
  '/api/users/me': {
    put: endpoint('Users', 'Edit your own name and phone', {
      body: object({ fullName: string('Siti Aminah'), phone: string('081234567890') }, ['fullName']), data: one('user', 'User'),
    }),
  },
  '/api/users/me/password': {
    put: endpoint('Users', 'Change your password. Other sessions end and new tokens are returned.', {
      body: object({ currentPassword: string('Rahasia123'), newPassword: string('Rahasia456') }, ['currentPassword', 'newPassword']),
      data: ref('Tokens'),
    }),
  },
  '/api/users/{id}': withId({
    get: endpoint('Users', 'One student (admin)', { data: one('user', 'User'), errors: [403, 404] }),
    put: endpoint('Users', 'Edit, activate or deactivate a student (admin)', {
      body: studentBody, data: one('user', 'User'), errors: [403, 404, 409],
    }),
    delete: endpoint('Users', 'Delete a student without reports or claims (admin)', { errors: [403, 404, 409] }),
  }),

  '/api/admin/stats': {
    get: endpoint('Admin', 'Dashboard counters and the five newest reports', { data: ref('Stats'), errors: [403] }),
  },
  '/api/admin/assistant': {
    post: endpoint('Admin', 'Chat with the AI assistant. It never changes data: "action" is a request that the admin must confirm.', {
      body: object({ messages: list(object({ from: oneOf(['admin', 'assistant']), text: string('Which claims are waiting?') })) }, ['messages']),
      data: ref('AssistantAnswer'), errors: [403, 503],
    }),
  },

  '/uploads/{name}': {
    get: {
      tags: ['System'],
      summary: 'An uploaded photo',
      security: [],
      parameters: [{ name: 'name', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'The image', content: { 'image/jpeg': {}, 'image/png': {} } },
        404: errorResponse(404),
      },
    },
  },
};

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'UMYFind API',
    version: '1.0.0',
    description: 'Campus lost and found for Universitas Muhammadiyah Yogyakarta. '
      + 'Log in with POST /api/auth/login, copy the accessToken, press Authorize and paste it.',
  },
  servers: [{ url: '/' }],
  security: [{ bearerAuth: [] }],
  tags: ['Auth', 'Reports', 'Claims', 'Saved items', 'Categories', 'Users', 'Admin', 'System'].map((name) => ({ name })),
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas,
  },
  paths,
};
