const { Op } = require('sequelize');
const { SavedItem, ItemReport, Category } = require('../models');
const { contains, toPage } = require('./helpers');

const INCLUDE = [{
  model: ItemReport, as: 'report', required: true, include: [{ model: Category, as: 'category' }],
}];

// SAV-3 and SAV-6: a student's saved items, newest first.
async function search({ userId, q, reportId }, page, limit) {
  const where = { userId };
  if (reportId) where.reportId = reportId;
  if (q) {
    const match = contains(q);
    where[Op.or] = [{ note: match }, { '$report.title$': match }, { '$report.location$': match }];
  }
  const result = await SavedItem.findAndCountAll({
    where,
    include: INCLUDE,
    order: [['createdAt', 'DESC'], ['id', 'DESC']],
    limit,
    offset: (page - 1) * limit,
  });
  return toPage(result, page, limit);
}

const findForUser = (id, userId) => SavedItem.findOne({ where: { id, userId }, include: INCLUDE });
const exists = async (userId, reportId) => (await SavedItem.count({ where: { userId, reportId } })) > 0;
const create = (data) => SavedItem.create(data);
const updateNote = (id, note) => SavedItem.update({ note }, { where: { id } });
const remove = (id, userId) => SavedItem.destroy({ where: { id, userId } });
const removeAll = (userId) => SavedItem.destroy({ where: { userId } });

module.exports = { search, findForUser, exists, create, updateNote, remove, removeAll };
