const v = require('../../src/utils/validators');

const register = { fullName: 'Siti Aminah', nim: '20240140001', email: 'siti@umy.ac.id', password: 'Rahasia123' };
const category = {
  id: 1,
  customFields: [
    { key: 'brand', label: 'Brand', type: 'text', required: true },
    { key: 'count', label: 'Count', type: 'number', required: false },
  ],
};
const report = {
  type: 'LOST', title: 'Black wallet', location: 'Library', eventDate: '2026-01-15', attributes: '{"brand":"Fossil"}',
};

describe('registration (AUTH-2)', () => {
  test('accepts a valid form', () => expect(v.validateRegister(register)).toEqual({}));

  test.each([
    ['fullName', ''], ['fullName', 'x'.repeat(101)], ['nim', '12ab'], ['nim', '123'], ['email', 'not-an-email'],
    ['phone', 'abc'], ['password', 'short1'], ['password', 'onlyletters'], ['password', '12345678'],
    ['password', `a1${'x'.repeat(80)}`],
  ])('rejects %s = %s', (field, value) => {
    expect(Object.keys(v.validateRegister({ ...register, [field]: value }))).toEqual([field]);
  });
});

describe('reports (REP-1 to REP-4)', () => {
  const errorsFor = (changes, hasPhoto = false) => Object.keys(
    v.validateReport({ ...report, ...changes }, category, { hasPhoto }).errors,
  );

  test('accepts a valid lost report', () => expect(errorsFor({})).toEqual([]));
  test('a found report needs a photo and a storage location', () => {
    expect(errorsFor({ type: 'FOUND' })).toEqual(['storageLocation', 'photo']);
    expect(errorsFor({ type: 'FOUND', storageLocation: 'Security post' }, true)).toEqual([]);
  });
  test.each([
    ['type', { type: 'STOLEN' }], ['title', { title: 'abc' }], ['description', { description: 'x'.repeat(501) }],
    ['location', { location: ' ' }], ['eventDate', { eventDate: '2026-02-31' }], ['eventDate', { eventDate: '2999-01-01' }],
    ['attributes.brand', { attributes: '{}' }], ['attributes.count', { attributes: '{"brand":"A","count":"two"}' }],
    ['attributes', { attributes: 'not json' }],
  ])('rejects a bad %s', (field, changes) => expect(errorsFor(changes)).toEqual([field]));

  test('keeps only the fields the category defines', () => {
    const { data } = v.validateReport({ ...report, attributes: '{"brand":"A","hack":"x"}' }, category, {});
    expect(data.attributes).toEqual({ brand: 'A' });
  });
});

describe('today (D8)', () => {
  afterEach(() => jest.useRealTimers());
  test('uses the date in Yogyakarta, not UTC', () => {
    jest.useFakeTimers({ now: new Date('2026-12-22T18:00:00Z') }); // 01:00 WIB on the 23rd
    expect(v.todayString()).toBe('2026-12-23');
  });
});

describe('categories (CAT-1)', () => {
  const base = { name: 'Sports', icon: 'other', customFields: [] };
  const field = { label: 'Serial number', type: 'text' };
  test('builds a key from the label', () => {
    expect(v.normalizeCustomFields([field])[0]).toEqual({ key: 'serial_number', label: 'Serial number', type: 'text', required: false });
  });
  test.each([
    ['short name', { name: 'ab' }], ['unknown icon', { icon: 'rocket' }], ['six fields', { customFields: Array(6).fill(field) }],
    ['same label twice', { customFields: [field, field] }], ['label without letters', { customFields: [{ label: '!!!', type: 'text' }] }],
    ['unknown type', { customFields: [{ label: 'Brand', type: 'date' }] }],
  ])('rejects %s', (_, changes) => expect(v.validateCategory({ ...base, ...changes })).not.toEqual({}));
});

describe('claims and notes', () => {
  test('proof needs at least 20 characters (CLM-3)', () => {
    expect(v.validateClaim({ proofDescription: 'mine', contactPhone: '081234567890' }).errors).toHaveProperty('proofDescription');
  });
  test('rejecting needs a note, approving does not (CLM-8)', () => {
    expect(v.validateReview({ decision: 'REJECTED' }).errors).toHaveProperty('note');
    expect(v.validateReview({ decision: 'APPROVED' }).errors).toEqual({});
  });
  test('a saved note has at most 200 characters (SAV-4)', () => {
    expect(v.validateSavedNote({ note: 'x'.repeat(201) }).errors).toHaveProperty('note');
    expect(v.validateSavedNote({}).note).toBe('');
  });
});
