const auth = require('../services/auth.service');
const { ok, created } = require('../utils/response');

const register = async (req, res) => created(
  res, { user: await auth.register(req.body) }, 'Registration successful. Please log in.',
);
const login = async (req, res) => ok(res, await auth.login(req.body), 'Login successful');
const refresh = async (req, res) => ok(res, await auth.refresh(req.body.refreshToken), 'Token refreshed');

async function logout(req, res) {
  await auth.logout(req.user.id, req.body.refreshToken);
  return ok(res, null, 'Logged out');
}

const me = async (req, res) => ok(res, { user: await auth.me(req.user.id) });

module.exports = { register, login, refresh, logout, me };
