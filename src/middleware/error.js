const { UniqueConstraintError, ForeignKeyConstraintError } = require('sequelize');
const { ApiError } = require('../utils/response');

function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.path}`));
}

// Known errors keep their status. Two requests at the same moment can both pass a check
// in a service; the database then refuses the second one, which is a 409.
function toApiError(err) {
  if (err instanceof ApiError) return err;
  if (err.type === 'entity.parse.failed') return new ApiError(400, 'Request body is not valid JSON');
  if (err.type === 'entity.too.large') return new ApiError(413, 'Request body is too large');
  if (err instanceof UniqueConstraintError) return new ApiError(409, 'This record already exists');
  if (err instanceof ForeignKeyConstraintError) return new ApiError(409, 'This record is still used by other data');
  // PostgreSQL class 22: a value the column cannot hold, for example a NUL character
  if (String(err.original?.code).startsWith('22')) return new ApiError(400, 'A value is not valid');
  if (err.status >= 400 && err.status < 500) return new ApiError(err.status, 'The request is not valid');
  return null;
}

// Turns every error into the standard JSON envelope.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const known = toApiError(err);
  if (!known) {
    console.error(err);
    return res.status(500).json({ success: false, message: 'Something went wrong on the server' });
  }
  const body = { success: false, message: known.message };
  if (known.errors) body.errors = known.errors;
  return res.status(known.status).json(body);
}

module.exports = { notFound, errorHandler };
