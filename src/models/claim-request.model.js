module.exports = (sequelize, DataTypes) => sequelize.define('ClaimRequest', {
  reportId: { type: DataTypes.INTEGER, allowNull: false },
  claimantId: { type: DataTypes.INTEGER, allowNull: false },
  proofDescription: { type: DataTypes.TEXT, allowNull: false },
  proofPhotoUrl: DataTypes.STRING(255),
  contactPhone: { type: DataTypes.STRING(20), allowNull: false },
  status: { type: DataTypes.ENUM('PENDING', 'APPROVED', 'REJECTED'), allowNull: false, defaultValue: 'PENDING' },
  adminNote: DataTypes.STRING(255),
  reviewedBy: DataTypes.INTEGER,
  reviewedAt: DataTypes.DATE,
}, { tableName: 'claim_requests' });
