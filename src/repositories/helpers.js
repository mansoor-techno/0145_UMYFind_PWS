const { Op } = require('sequelize');
const { sequelize } = require('../models');

// Case-insensitive "contains". % and _ typed by the user are matched literally.
const contains = (text) => ({ [Op.iLike]: `%${text.replace(/[\\%_]/g, '\\$&')}%` });

// Runs work in one transaction: everything is saved, or nothing is.
const inTransaction = (work) => sequelize.transaction(work);

function toPage({ rows, count }, page, limit) {
  return { rows, page, total: count, hasMore: page * limit < count };
}

module.exports = { contains, inTransaction, toPage };
