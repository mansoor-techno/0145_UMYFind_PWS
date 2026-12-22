module.exports = (sequelize, DataTypes) => sequelize.define('User', {
  fullName: { type: DataTypes.STRING(100), allowNull: false },
  nim: { type: DataTypes.STRING(20), unique: true },
  email: { type: DataTypes.STRING(100), allowNull: false, unique: true },
  phone: DataTypes.STRING(20),
  passwordHash: { type: DataTypes.STRING(255), allowNull: false },
  role: { type: DataTypes.ENUM('STUDENT', 'ADMIN'), allowNull: false, defaultValue: 'STUDENT' },
  isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
}, { tableName: 'users' });
