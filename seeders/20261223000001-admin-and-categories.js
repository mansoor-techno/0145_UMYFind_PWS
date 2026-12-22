const bcrypt = require('bcrypt');

const text = (key, label, required = false) => ({ key, label, type: 'text', required });
const number = (key, label) => ({ key, label, type: 'number', required: false });

// CAT-6
const CATEGORIES = [
  ['Electronics', 'electronics', [text('brand', 'Brand'), text('color', 'Color'), text('serial_number', 'Serial number')]],
  ['Wallets and Cards', 'wallet', [text('color', 'Color'), text('brand', 'Brand')]],
  ['Keys', 'key', [number('number_of_keys', 'Number of keys'), text('keychain_description', 'Keychain description')]],
  ['Bags', 'bag', [text('brand', 'Brand'), text('color', 'Color')]],
  ['Books and Stationery', 'book', [text('title_or_subject', 'Title or subject')]],
  ['Clothing and Accessories', 'clothing', [text('size', 'Size'), text('color', 'Color')]],
  ['Documents', 'document', [text('document_type', 'Document type', true), text('name_on_document', 'Name on document')]],
  ['Others', 'other', []],
];

module.exports = {
  async up(queryInterface) {
    const password = process.env.ADMIN_PASSWORD;
    if (!password || password.length < 8) {
      throw new Error('Set ADMIN_PASSWORD (at least 8 characters) in .env before seeding.');
    }
    const now = new Date();
    // AUTHZ-6: the admin account comes from the seed, never from public registration.
    await queryInterface.bulkInsert('users', [{
      full_name: 'UMYFind Admin',
      email: 'admin@umyfind.ac.id',
      password_hash: await bcrypt.hash(password, 10),
      role: 'ADMIN',
      created_at: now,
      updated_at: now,
    }], { ignoreDuplicates: true });

    await queryInterface.bulkInsert('categories', CATEGORIES.map(([name, icon, fields]) => ({
      name, icon, custom_fields: JSON.stringify(fields), created_at: now, updated_at: now,
    })), { ignoreDuplicates: true });
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('users', { email: 'admin@umyfind.ac.id' });
    await queryInterface.bulkDelete('categories', { name: CATEGORIES.map(([name]) => name) });
  },
};
