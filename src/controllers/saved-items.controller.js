const savedItems = require('../services/saved-item.service');
const { ok, created } = require('../utils/response');
const { optionalId, parseId, readPage, readText } = require('../utils/requests');

const savedItemId = (req) => parseId(req.params.id, 'Saved item');

const list = async (req, res) => ok(res, await savedItems.search({
  userId: req.user.id,
  q: readText(req.query.q),
  reportId: optionalId(req.query.reportId),
}, readPage(req.query.page)));
const getOne = async (req, res) => ok(res, { savedItem: await savedItems.get(savedItemId(req), req.user.id) });
const create = async (req, res) => created(
  res, { savedItem: await savedItems.create(req.body, req.user.id) }, 'Report saved',
);
const update = async (req, res) => ok(
  res, { savedItem: await savedItems.updateNote(savedItemId(req), req.body, req.user.id) }, 'Note updated',
);

async function remove(req, res) {
  await savedItems.remove(savedItemId(req), req.user.id);
  return ok(res, null, 'Removed from saved items');
}

async function clear(req, res) {
  await savedItems.clear(req.user.id);
  return ok(res, null, 'Saved items cleared');
}

module.exports = { list, getOne, create, update, remove, clear };
