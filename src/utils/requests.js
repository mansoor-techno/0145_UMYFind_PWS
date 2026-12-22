const { ApiError } = require('./response');

const PAGE_SIZE = 20; // REP-6
const MAX_ID = 2147483647; // PostgreSQL INTEGER

// An id that cannot exist is answered like one that does not exist: 404.
function parseId(value, what) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0 || id > MAX_ID) throw new ApiError(404, `${what} not found`);
  return id;
}

const optionalId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 && id <= MAX_ID ? id : undefined;
};

const readText = (value) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);
const readPage = (value) => Math.min(100000, Math.max(1, Number.parseInt(value, 10) || 1));

// A filter value from a fixed list, for example ?status=open
function readOption(value, options) {
  const option = String(value || '').toUpperCase();
  return options.includes(option) ? option : undefined;
}

function throwIfInvalid(errors, message = 'Please check the form') {
  if (Object.keys(errors).length) throw new ApiError(400, message, errors);
}

module.exports = { PAGE_SIZE, parseId, optionalId, readText, readPage, readOption, throwIfInvalid };
