const { Op } = require('sequelize');
const { RefreshToken } = require('../models');

const create = (data, transaction) => RefreshToken.create(data, { transaction });

/**
 * Revokes a valid token and returns its row, or null when it is unknown, expired or
 * already used. The check and the update are one statement, so a refresh token
 * can never be exchanged twice.
 */
async function consume(tokenHash) {
  const [, rows] = await RefreshToken.update(
    { revokedAt: new Date() },
    { where: { tokenHash, revokedAt: null, expiresAt: { [Op.gt]: new Date() } }, returning: true },
  );
  return rows[0] || null;
}

const revokeForUser = (userId, tokenHash) => RefreshToken.update(
  { revokedAt: new Date() },
  { where: { userId, tokenHash, revokedAt: null } },
);

// Logs a user out everywhere.
const revokeAllForUser = (userId, transaction) => RefreshToken.update(
  { revokedAt: new Date() },
  { where: { userId, revokedAt: null }, transaction },
);

module.exports = { create, consume, revokeForUser, revokeAllForUser };
