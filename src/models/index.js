const { Sequelize, DataTypes } = require('sequelize');
const { databaseOptions } = require('../config/database');

const { url, options } = databaseOptions();
const sequelize = new Sequelize(url, options);

const User = require('./user.model')(sequelize, DataTypes);
const RefreshToken = require('./refresh-token.model')(sequelize, DataTypes);
const Category = require('./category.model')(sequelize, DataTypes);
const ItemReport = require('./item-report.model')(sequelize, DataTypes);
const StoredFile = require('./stored-file.model')(sequelize, DataTypes);

// One-to-many
User.hasMany(RefreshToken, { foreignKey: 'userId' });
RefreshToken.belongsTo(User, { foreignKey: 'userId' });

User.hasMany(ItemReport, { foreignKey: 'userId', as: 'reports' });
ItemReport.belongsTo(User, { foreignKey: 'userId', as: 'reporter' });

Category.hasMany(ItemReport, { foreignKey: 'categoryId', as: 'reports' });
ItemReport.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });

module.exports = {
  sequelize, User, RefreshToken, Category, ItemReport, StoredFile,
};
