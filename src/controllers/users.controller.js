const users = require('../services/user.service');
const auth = require('../services/auth.service');
const { ok, created } = require('../utils/response');
const { parseId, readPage, readText } = require('../utils/requests');

const studentId = (req) => parseId(req.params.id, 'Student');

// GET /api/users?q=&active=true|false&page=
async function list(req, res) {
  const active = { true: true, false: false }[req.query.active];
  return ok(res, await users.search({ q: readText(req.query.q), active }, readPage(req.query.page)));
}

const getOne = async (req, res) => ok(res, { user: await users.getStudent(studentId(req)) });
const create = async (req, res) => created(
  res, { user: await users.createStudent(req.body) }, 'Student account created',
);
const update = async (req, res) => ok(
  res, { user: await users.updateStudent(studentId(req), req.body) }, 'Student updated',
);

async function remove(req, res) {
  await users.removeStudent(studentId(req));
  return ok(res, null, 'Student deleted');
}

const updateMe = async (req, res) => ok(
  res, { user: await users.updateProfile(req.user.id, req.body) }, 'Profile updated',
);
const changePassword = async (req, res) => ok(
  res, await auth.changePassword(req.user.id, req.body), 'Password changed',
);

module.exports = { list, getOne, create, update, remove, updateMe, changePassword };
