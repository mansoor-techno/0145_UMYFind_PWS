module.exports = (sequelize, DataTypes) => sequelize.define('Category', {
  name: { type: DataTypes.STRING(40), allowNull: false },
  icon: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'other' },
  customFields: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
}, { tableName: 'categories' });
