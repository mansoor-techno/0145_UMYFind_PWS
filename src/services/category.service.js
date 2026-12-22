const categories = require('../repositories/category.repository');
const { ApiError } = require('../utils/response');
const { toCategory } = require('../utils/serializers');
const { throwIfInvalid } = require('../utils/requests');
const { validateCategory, normalizeCustomFields } = require('../utils/validators');

async function load(id) {
  const category = await categories.findById(id);
  if (!category) throw new ApiError(404, 'Category not found');
  return category;
}

async function readBody(body, exceptId) {
  throwIfInvalid(validateCategory(body));
  const name = String(body.name).trim();
  if (await categories.nameTaken(name, exceptId)) {
    throw new ApiError(409, 'A category with this name already exists', { name: 'Name already used' });
  }
  return { name, icon: body.icon, customFields: normalizeCustomFields(body.customFields || []) };
}

const search = async (q) => (await categories.search(q)).map(toCategory);
const get = async (id) => toCategory(await load(id));

// CAT-1
async function create(body) {
  const category = await categories.create(await readBody(body));
  return get(category.id);
}

// CAT-3
async function update(id, body) {
  await load(id);
  await categories.update(id, await readBody(body, id));
  return get(id);
}

// CAT-4
async function remove(id) {
  const count = (await load(id)).get('reportCount');
  if (count > 0) throw new ApiError(409, `This category is used by ${count} report(s) and cannot be deleted`);
  await categories.remove(id);
}

module.exports = { search, get, create, update, remove };
