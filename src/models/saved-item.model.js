module.exports = (sequelize, DataTypes) => sequelize.define('SavedItem', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  reportId: { type: DataTypes.INTEGER, allowNull: false },
  note: { type: DataTypes.STRING(200), allowNull: false, defaultValue: '' },
}, { tableName: 'saved_items' });
