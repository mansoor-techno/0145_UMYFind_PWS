module.exports = (sequelize, DataTypes) => sequelize.define('ItemReport', {
  userId: { type: DataTypes.INTEGER, allowNull: false },
  categoryId: { type: DataTypes.INTEGER, allowNull: false },
  type: { type: DataTypes.ENUM('LOST', 'FOUND'), allowNull: false },
  title: { type: DataTypes.STRING(100), allowNull: false },
  description: DataTypes.TEXT,
  location: { type: DataTypes.STRING(150), allowNull: false },
  eventDate: { type: DataTypes.DATEONLY, allowNull: false },
  storageLocation: DataTypes.STRING(150),
  photoUrl: DataTypes.STRING(255),
  attributes: { type: DataTypes.JSONB, allowNull: false, defaultValue: {} },
  showContact: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  status: {
    type: DataTypes.ENUM('OPEN', 'CLAIMED', 'RETURNED', 'CLOSED'), allowNull: false, defaultValue: 'OPEN',
  },
}, { tableName: 'item_reports' });
