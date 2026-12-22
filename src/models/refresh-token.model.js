module.exports = (sequelize, DataTypes) => sequelize.define('RefreshToken', {
  userId: { type: DataTypes.INTEGER, allowNull: false },
  tokenHash: { type: DataTypes.CHAR(64), allowNull: false, unique: true },
  expiresAt: { type: DataTypes.DATE, allowNull: false },
  revokedAt: DataTypes.DATE,
}, { tableName: 'refresh_tokens', updatedAt: false });
