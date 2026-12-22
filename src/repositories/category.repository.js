const { Op } = require('sequelize');
const { sequelize, Category } = require('../models');
const { contains } = require('./helpers');

const REPORT_COUNT = [
  sequelize.literal('(SELECT COUNT(*)::int FROM item_reports r WHERE r.category_id = "Category"."id")'), 'reportCount',
];

const search = (q) => Category.findAll({
  where: q ? { name: contains(q) } : {},
  attributes: { include: [REPORT_COUNT] },
  order: [['name', 'ASC']],
});

const findById = (id) => Category.findByPk(id, { attributes: { include: [REPORT_COUNT] } });

const nameTaken = async (name, exceptId = 0) => (await Category.count({
  where: {
    [Op.and]: [
      sequelize.where(sequelize.fn('LOWER', sequelize.col('name')), name.toLowerCase()),
      { id: { [Op.ne]: exceptId } },
    ],
  },
})) > 0;

const create = (data) => Category.create(data);
const update = (id, data) => Category.update(data, { where: { id } });
const remove = (id) => Category.destroy({ where: { id } });

module.exports = { search, findById, nameTaken, create, update, remove };
