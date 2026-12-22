const savedItems = require('../repositories/saved-item.repository');
const reports = require('../repositories/report.repository');
const { ApiError } = require('../utils/response');
const { toSavedItem } = require('../utils/serializers');
const { PAGE_SIZE, optionalId, throwIfInvalid } = require('../utils/requests');
const { validateSavedNote } = require('../utils/validators');

async function load(id, userId) {
  const item = await savedItems.findForUser(id, userId);
  if (!item) throw new ApiError(404, 'Saved item not found');
  return item;
}

function readNote(body) {
  const { errors, note } = validateSavedNote(body);
  throwIfInvalid(errors);
  return note;
}

// SAV-3, SAV-6
async function search(filters, page) {
  const { rows, ...paging } = await savedItems.search(filters, page, PAGE_SIZE);
  return { savedItems: rows.map(toSavedItem), ...paging };
}

const get = async (id, userId) => toSavedItem(await load(id, userId));

// SAV-2: no duplicates
async function create(body, userId) {
  const reportId = optionalId(body.reportId);
  if (!reportId) throwIfInvalid({ reportId: 'Choose a report' });
  const note = readNote(body);
  if (!(await reports.findById(reportId))) throw new ApiError(404, 'Report not found');
  if (await savedItems.exists(userId, reportId)) throw new ApiError(409, 'This report is already saved');
  const item = await savedItems.create({ userId, reportId, note });
  return get(item.id, userId);
}

// SAV-4
async function updateNote(id, body, userId) {
  await load(id, userId);
  await savedItems.updateNote(id, readNote(body));
  return get(id, userId);
}

// SAV-5
async function remove(id, userId) {
  if (!(await savedItems.remove(id, userId))) throw new ApiError(404, 'Saved item not found');
}

const clear = (userId) => savedItems.removeAll(userId);

module.exports = { search, get, create, updateNote, remove, clear };
