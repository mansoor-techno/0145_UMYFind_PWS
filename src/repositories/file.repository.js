const { StoredFile } = require('../models');

const create = (data, transaction) => StoredFile.create(data, { transaction });
const findByName = (name) => StoredFile.findByPk(name);
const removeByNames = (names, transaction) => StoredFile.destroy({ where: { name: names }, transaction });

module.exports = { create, findByName, removeByNames };
