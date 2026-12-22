const categories = require('../services/category.service');
const { ok, created } = require('../utils/response');
const { parseId, readText } = require('../utils/requests');

const categoryId = (req) => parseId(req.params.id, 'Category');

const list = async (req, res) => ok(res, { categories: await categories.search(readText(req.query.q)) });
const getOne = async (req, res) => ok(res, { category: await categories.get(categoryId(req)) });
const create = async (req, res) => created(
  res, { category: await categories.create(req.body) }, 'Category created',
);
const update = async (req, res) => ok(
  res, { category: await categories.update(categoryId(req), req.body) }, 'Category updated',
);

async function remove(req, res) {
  await categories.remove(categoryId(req));
  return ok(res, null, 'Category deleted');
}

module.exports = { list, getOne, create, update, remove };
