module.exports = (sequelize, DataTypes) => sequelize.define('StoredFile', {
  name: { type: DataTypes.STRING(40), primaryKey: true },
  mimeType: { type: DataTypes.STRING(30), allowNull: false },
  content: { type: DataTypes.BLOB, allowNull: false },
}, { tableName: 'stored_files', updatedAt: false });
