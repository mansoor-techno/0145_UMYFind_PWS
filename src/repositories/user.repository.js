const { Op } = require('sequelize');
const { sequelize, User } = require('../models');
const { contains, toPage } = require('./helpers');

const COUNTS = [
  [sequelize.literal('(SELECT COUNT(*)::int FROM item_reports r WHERE r.user_id = "User"."id")'), 'reportCount'],
  [sequelize.literal('(SELECT COUNT(*)::int FROM claim_requests c WHERE c.claimant_id = "User"."id")'), 'claimCount'],
];

const findById = (id) => User.findByPk(id);
const findByEmail = (email) => User.findOne({ where: { email } });
const create = (data) => User.create(data);
const update = (id, data, transaction) => User.update(data, { where: { id }, transaction });
const remove = (id) => User.destroy({ where: { id } });

// Accounts, other than exceptId, that already use this email or NIM.
const findConflicts = (email, nim, exceptId = 0) => User.findAll({
  attributes: ['email', 'nim'],
  where: { [Op.or]: [{ email }, { nim }], id: { [Op.ne]: exceptId } },
});

const findStudent = (id) => User.findOne({
  where: { id, role: 'STUDENT' },
  attributes: { include: COUNTS },
});

// USR-1, USR-5
async function searchStudents({ q, active }, page, limit) {
  const where = { role: 'STUDENT' };
  if (q) where[Op.or] = [{ fullName: contains(q) }, { nim: contains(q) }, { email: contains(q) }];
  if (active !== undefined) where.isActive = active;
  const result = await User.findAndCountAll({
    where,
    attributes: { include: COUNTS },
    order: [['fullName', 'ASC'], ['id', 'ASC']],
    limit,
    offset: (page - 1) * limit,
  });
  return toPage(result, page, limit);
}

module.exports = {
  findById, findByEmail, create, update, remove, findConflicts, findStudent, searchStudents,
};
