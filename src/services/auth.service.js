const bcrypt = require('bcrypt');
const users = require('../repositories/user.repository');
const tokens = require('../repositories/token.repository');
const { ApiError } = require('../utils/response');
const { toUser } = require('../utils/serializers');
const { throwIfInvalid } = require('../utils/requests');
const { isBlank, validateLogin } = require('../utils/validators');
const {
  signAccessToken, generateRefreshToken, hashToken, refreshTokenExpiry,
} = require('../utils/tokens');
const userService = require('./user.service');

// Compared when the email is unknown, so both cases take the same time.
const DUMMY_HASH = bcrypt.hashSync('no-such-account', 10);
const EXPIRED = 'Session expired. Please log in again.';

async function issueTokens(user) {
  const refreshToken = generateRefreshToken();
  await tokens.create({ userId: user.id, tokenHash: hashToken(refreshToken), expiresAt: refreshTokenExpiry() });
  return { accessToken: signAccessToken(user), refreshToken };
}

// AUTH-1 to AUTH-4. The role is always STUDENT, whatever the request says.
const register = (body) => userService.createStudent(body);

// AUTH-5, AUTH-9
async function login(body) {
  throwIfInvalid(validateLogin(body));
  const user = await users.findByEmail(String(body.email).trim().toLowerCase());
  const matches = await bcrypt.compare(String(body.password), user ? user.passwordHash : DUMMY_HASH);
  if (!user || !matches) throw new ApiError(401, 'Invalid email or password');
  if (!user.isActive) throw new ApiError(403, 'Account deactivated');
  return { ...(await issueTokens(user)), user: toUser(user) };
}

// AUTH-7: the old refresh token is revoked and a new pair is issued.
async function refresh(refreshToken) {
  if (isBlank(refreshToken)) throw new ApiError(401, 'Refresh token is required');
  const used = await tokens.consume(hashToken(String(refreshToken)));
  if (!used) throw new ApiError(401, EXPIRED);
  const user = await users.findById(used.userId);
  if (!user || !user.isActive) throw new ApiError(401, EXPIRED);
  return { ...(await issueTokens(user)), user: toUser(user) };
}

// AUTH-8
async function logout(userId, refreshToken) {
  if (!isBlank(refreshToken)) await tokens.revokeForUser(userId, hashToken(String(refreshToken)));
}

async function me(userId) {
  const user = await users.findById(userId);
  if (!user) throw new ApiError(404, 'User not found');
  return toUser(user);
}

// USR-6: every other session ends, and this one continues with new tokens.
async function changePassword(userId, body) {
  const user = await userService.changePassword(userId, body);
  return issueTokens(user);
}

module.exports = { register, login, refresh, logout, me, changePassword };
