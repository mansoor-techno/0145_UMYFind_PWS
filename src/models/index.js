const { Sequelize, DataTypes } = require('sequelize');
const { databaseOptions } = require('../config/database');

const { url, options } = databaseOptions();
const sequelize = new Sequelize(url, options);

const User = require('./user.model')(sequelize, DataTypes);
const RefreshToken = require('./refresh-token.model')(sequelize, DataTypes);
const Category = require('./category.model')(sequelize, DataTypes);
const ItemReport = require('./item-report.model')(sequelize, DataTypes);
const ClaimRequest = require('./claim-request.model')(sequelize, DataTypes);
const SavedItem = require('./saved-item.model')(sequelize, DataTypes);
const StoredFile = require('./stored-file.model')(sequelize, DataTypes);

// One-to-many
User.hasMany(RefreshToken, { foreignKey: 'userId' });
RefreshToken.belongsTo(User, { foreignKey: 'userId' });

User.hasMany(ItemReport, { foreignKey: 'userId', as: 'reports' });
ItemReport.belongsTo(User, { foreignKey: 'userId', as: 'reporter' });

Category.hasMany(ItemReport, { foreignKey: 'categoryId', as: 'reports' });
ItemReport.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });

ItemReport.hasMany(ClaimRequest, { foreignKey: 'reportId', as: 'claims' });
ClaimRequest.belongsTo(ItemReport, { foreignKey: 'reportId', as: 'report' });

User.hasMany(ClaimRequest, { foreignKey: 'claimantId', as: 'claims' });
ClaimRequest.belongsTo(User, { foreignKey: 'claimantId', as: 'claimant' });
ClaimRequest.belongsTo(User, { foreignKey: 'reviewedBy', as: 'reviewer' });

// Many-to-many: students and the reports they saved. The join row carries a note.
User.belongsToMany(ItemReport, { through: SavedItem, foreignKey: 'userId', otherKey: 'reportId', as: 'savedReports' });
ItemReport.belongsToMany(User, { through: SavedItem, foreignKey: 'reportId', otherKey: 'userId', as: 'savedBy' });
SavedItem.belongsTo(ItemReport, { foreignKey: 'reportId', as: 'report' });

module.exports = {
  sequelize, User, RefreshToken, Category, ItemReport, ClaimRequest, SavedItem, StoredFile,
};
