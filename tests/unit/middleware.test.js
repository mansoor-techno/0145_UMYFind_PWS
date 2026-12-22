const jwt = require('jsonwebtoken');
const { requireAuth } = require('../../src/middleware/auth');
const { requireRole } = require('../../src/middleware/role');
const { signAccessToken } = require('../../src/utils/tokens');

const run = (middleware, req) => {
  let result;
  middleware(req, {}, (err) => { result = err; });
  return result;
};
const withToken = (authorization) => ({ headers: { authorization } });

describe('requireAuth', () => {
  test('accepts a valid token and reads the user from it', () => {
    const req = withToken(`Bearer ${signAccessToken({ id: 7, role: 'ADMIN' })}`);
    expect(run(requireAuth, req)).toBeUndefined();
    expect(req.user).toEqual({ id: 7, role: 'ADMIN' });
  });
  test.each([
    ['no header', undefined, 'Authentication required'],
    ['another scheme', 'Basic abc', 'Authentication required'],
    ['a broken token', 'Bearer abc', 'Invalid access token'],
    ['another secret', `Bearer ${jwt.sign({ sub: 1 }, 'other')}`, 'Invalid access token'],
    ['an unsigned token', `Bearer ${jwt.sign({ sub: 1 }, '', { algorithm: 'none' })}`, 'Invalid access token'],
    ['an expired token', `Bearer ${jwt.sign({ sub: 1 }, 'test-secret', { expiresIn: -1 })}`, 'Access token expired'],
  ])('rejects %s with 401', (_, header, message) => {
    expect(run(requireAuth, withToken(header))).toMatchObject({ status: 401, message });
  });
});

describe('requireRole', () => {
  test('lets the right role through and answers 403 to others', () => {
    expect(run(requireRole('ADMIN'), { user: { role: 'ADMIN' } })).toBeUndefined();
    expect(run(requireRole('ADMIN'), { user: { role: 'STUDENT' } })).toMatchObject({ status: 403 });
    expect(run(requireRole('ADMIN'), {})).toMatchObject({ status: 403 });
  });
});
