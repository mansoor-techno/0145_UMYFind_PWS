const bcrypt = require('bcrypt');
const users = require('../repositories/user.repository');
const tokens = require('../repositories/token.repository');
const { inTransaction } = require('../repositories/helpers');
const { ApiError } = require('../utils/response');
const { toUser } = require('../utils/serializers');
const { PAGE_SIZE, throwIfInvalid } = require('../utils/requests');
const {
  isBlank, toBool, validateRegister, validateStudentUpdate, validateProfile, validatePasswordChange,
} = require('../utils/validators');

const BCRYPT_ROUNDS = 10;

const readPhone = (phone) => (isBlank(phone) ? null : String(phone).trim());

const readStudentFields = (body) => ({
  fullName: String(body.fullName).trim(),
  nim: String(body.nim).trim(),
  email: String(body.email).trim().toLowerCase(),
  phone: readPhone(body.phone),
});

// AUTH-3
async function checkConflicts({ email, nim }, exceptId) {
  const taken = await users.findConflicts(email, nim, exceptId);
  const errors = {};
  if (taken.some((u) => u.email === email)) errors.email = 'This email is already registered';
  if (taken.some((u) => u.nim === nim)) errors.nim = 'This NIM is already registered';
  if (Object.keys(errors).length) throw new ApiError(409, 'Account already exists', errors);
}

async function loadStudent(id) {
  const student = await users.findStudent(id);
  if (!student) throw new ApiError(404, 'Student not found');
  return student;
}

async function search(filters, page) {
  const { rows, ...paging } = await users.searchStudents(filters, page, PAGE_SIZE);
  return { users: rows.map(toUser), ...paging };
}

const getStudent = async (id) => toUser(await loadStudent(id));

// AUTH-1 and USR-2: registration and "add student" share the same rules.
async function createStudent(body) {
  throwIfInvalid(validateRegister(body));
  const fields = readStudentFields(body);
  await checkConflicts(fields);
  const passwordHash = await bcrypt.hash(String(body.password), BCRYPT_ROUNDS);
  const user = await users.create({ ...fields, passwordHash, role: 'STUDENT' });
  return getStudent(user.id);
}

// USR-3. A deactivated student is logged out everywhere (AUTH-9).
async function updateStudent(id, body) {
  const current = await loadStudent(id);
  throwIfInvalid(validateStudentUpdate(body));
  const fields = readStudentFields(body);
  await checkConflicts(fields, id);
  const isActive = body.isActive === undefined ? current.isActive : toBool(body.isActive);
  await inTransaction(async (transaction) => {
    await users.update(id, { ...fields, isActive }, transaction);
    if (!isActive) await tokens.revokeAllForUser(id, transaction);
  });
  return getStudent(id);
}

// USR-4
async function removeStudent(id) {
  const student = await loadStudent(id);
  const reports = student.get('reportCount');
  const claims = student.get('claimCount');
  if (reports > 0 || claims > 0) {
    throw new ApiError(409, `This student has ${reports} report(s) and ${claims} claim(s). Deactivate the account instead.`);
  }
  await users.remove(id);
}

// USR-6
async function updateProfile(id, body) {
  throwIfInvalid(validateProfile(body));
  await users.update(id, { fullName: String(body.fullName).trim(), phone: readPhone(body.phone) });
  const user = await users.findById(id);
  if (!user) throw new ApiError(404, 'User not found');
  return toUser(user);
}

async function changePassword(id, body) {
  throwIfInvalid(validatePasswordChange(body));
  const user = await users.findById(id);
  if (!user) throw new ApiError(404, 'User not found');
  if (!(await bcrypt.compare(String(body.currentPassword), user.passwordHash))) {
    throwIfInvalid({ currentPassword: 'Current password is not correct' });
  }
  const passwordHash = await bcrypt.hash(String(body.newPassword), BCRYPT_ROUNDS);
  await inTransaction(async (transaction) => {
    await users.update(id, { passwordHash }, transaction);
    await tokens.revokeAllForUser(id, transaction);
  });
  return user;
}

module.exports = {
  search, getStudent, createStudent, updateStudent, removeStudent, updateProfile, changePassword,
};
