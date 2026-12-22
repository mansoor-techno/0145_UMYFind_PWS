const { Op } = require('sequelize');
const { ClaimRequest, ItemReport, Category, User } = require('../models');
const { contains, toPage } = require('./helpers');

const INCLUDE = [
  { model: ItemReport, as: 'report', required: true, include: [{ model: Category, as: 'category' }] },
  { model: User, as: 'claimant', required: true, attributes: ['id', 'fullName', 'nim'] },
  { model: User, as: 'reviewer', attributes: ['fullName'] },
];

/**
 * CLM-4 and CLM-7: newest first, paged.
 * filters: { q, status, claimantId, reportId, searchStudents }
 */
async function search(filters, page, limit) {
  const where = {};
  if (filters.q) {
    const match = contains(filters.q);
    where[Op.or] = [{ '$report.title$': match }];
    if (filters.searchStudents) {
      where[Op.or].push({ '$claimant.full_name$': match }, { '$claimant.nim$': match });
    }
  }
  if (filters.status) where.status = filters.status;
  if (filters.claimantId) where.claimantId = filters.claimantId;
  if (filters.reportId) where.reportId = filters.reportId;
  const result = await ClaimRequest.findAndCountAll({
    where,
    include: INCLUDE,
    order: [['createdAt', 'DESC'], ['id', 'DESC']],
    limit,
    offset: (page - 1) * limit,
  });
  return toPage(result, page, limit);
}

const findById = (id) => ClaimRequest.findByPk(id, { include: INCLUDE });

const hasPending = async (reportId, claimantId, transaction) => (await ClaimRequest.count({
  where: { reportId, claimantId, status: 'PENDING' }, transaction,
})) > 0;

const countApproved = (reportId, transaction) => ClaimRequest.count({
  where: { reportId, status: 'APPROVED' }, transaction,
});

const proofPhotosForReport = async (reportId, transaction) => (await ClaimRequest.findAll({
  attributes: ['proofPhotoUrl'],
  where: { reportId, proofPhotoUrl: { [Op.ne]: null } },
  transaction,
})).map((claim) => claim.proofPhotoUrl);

const create = (data, transaction) => ClaimRequest.create(data, { transaction });

// Changes a claim only while it is PENDING. Returns false if it was reviewed meanwhile.
async function updatePending(id, data, transaction) {
  const [count] = await ClaimRequest.update(data, { where: { id, status: 'PENDING' }, transaction });
  return count > 0;
}

const removePending = async (id, transaction) => (await ClaimRequest.destroy({
  where: { id, status: 'PENDING' }, transaction,
})) > 0;

const updateOtherPending = (reportId, exceptId, data, transaction) => ClaimRequest.update(data, {
  where: { reportId, id: { [Op.ne]: exceptId }, status: 'PENDING' }, transaction,
});

module.exports = {
  search, findById, hasPending, countApproved, proofPhotosForReport, create, updatePending, removePending,
  updateOtherPending,
};
