const { Op } = require('sequelize');
const { sequelize, ItemReport, Category, User } = require('../models');
const { contains, toPage } = require('./helpers');

const claimCount = (extra = '') => sequelize.literal(
  `(SELECT COUNT(*)::int FROM claim_requests cr WHERE cr.report_id = "ItemReport"."id"${extra})`,
);

const WITH_DETAILS = {
  attributes: {
    include: [[claimCount(), 'claimCount'], [claimCount(" AND cr.status = 'APPROVED'"), 'approvedClaimCount']],
  },
  include: [
    { model: Category, as: 'category' },
    { model: User, as: 'reporter', attributes: ['id', 'fullName', 'phone'] },
  ],
};

/**
 * REP-6 and REP-10: newest first, paged.
 * filters: { q, type, categoryId, status, from, to, userId, includeClosed }
 */
async function search(filters, page, limit) {
  const where = {};
  if (filters.q) {
    const match = contains(filters.q);
    where[Op.or] = [{ title: match }, { description: match }, { location: match }];
  }
  if (filters.type) where.type = filters.type;
  if (filters.categoryId) where.categoryId = filters.categoryId;
  if (filters.userId) where.userId = filters.userId;
  if (filters.status) where.status = filters.status;
  else if (!filters.includeClosed) where.status = { [Op.ne]: 'CLOSED' };
  if (filters.from || filters.to) {
    where.eventDate = {
      ...(filters.from && { [Op.gte]: filters.from }),
      ...(filters.to && { [Op.lte]: filters.to }),
    };
  }
  const result = await ItemReport.findAndCountAll({
    ...WITH_DETAILS,
    where,
    order: [['createdAt', 'DESC'], ['id', 'DESC']],
    limit,
    offset: (page - 1) * limit,
  });
  return toPage(result, page, limit);
}

const findById = (id) => ItemReport.findByPk(id, WITH_DETAILS);

// Locks the row until the transaction ends, so its status cannot change meanwhile.
const lockById = (id, transaction) => ItemReport.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });

const create = (data, transaction) => ItemReport.create(data, { transaction });
const update = (id, data, transaction) => ItemReport.update(data, { where: { id }, transaction });
const remove = (id, transaction) => ItemReport.destroy({ where: { id }, transaction });

module.exports = { search, findById, lockById, create, update, remove };
