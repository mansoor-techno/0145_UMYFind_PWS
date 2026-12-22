const { Sequelize, DataTypes } = require('sequelize');
const { databaseOptions } = require('../config/database');

const { url, options } = databaseOptions();
const sequelize = new Sequelize(url, options);

const User = require('./user.model')(sequelize, DataTypes);
const RefreshToken = require('./refresh-token.model')(sequelize, DataTypes);

// One-to-many
User.hasMany(RefreshToken, { foreignKey: 'userId' });
RefreshToken.belongsTo(User, { foreignKey: 'userId' });

module.exports = {
  sequelize, User, RefreshToken,
};
