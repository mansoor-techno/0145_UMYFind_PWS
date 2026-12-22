module.exports = {
  async up(queryInterface, Sequelize) {
    const timestamps = {
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
    };

    // custom_fields: [{ "key": "brand", "label": "Brand", "type": "text", "required": false }]
    await queryInterface.createTable('categories', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      name: { type: Sequelize.STRING(40), allowNull: false },
      icon: { type: Sequelize.STRING(30), allowNull: false, defaultValue: 'other' },
      custom_fields: { type: Sequelize.JSONB, allowNull: false, defaultValue: [] },
      ...timestamps,
    });
    // "Keys" and "keys" are the same category name.
    await queryInterface.sequelize.query('CREATE UNIQUE INDEX categories_name_unique ON categories (LOWER(name))');

    // Uploaded photos. Kept in the database because Vercel's disk is not persistent.
    await queryInterface.createTable('stored_files', {
      name: { type: Sequelize.STRING(40), primaryKey: true },
      mime_type: { type: Sequelize.STRING(30), allowNull: false },
      content: { type: Sequelize.BLOB, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
    });

    await queryInterface.createTable('item_reports', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      user_id: {
        type: Sequelize.INTEGER, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'RESTRICT',
      },
      category_id: {
        type: Sequelize.INTEGER, allowNull: false, references: { model: 'categories', key: 'id' }, onDelete: 'RESTRICT',
      },
      type: { type: Sequelize.ENUM('LOST', 'FOUND'), allowNull: false },
      title: { type: Sequelize.STRING(100), allowNull: false },
      description: { type: Sequelize.TEXT },
      location: { type: Sequelize.STRING(150), allowNull: false },
      event_date: { type: Sequelize.DATEONLY, allowNull: false },
      storage_location: { type: Sequelize.STRING(150) },
      photo_url: { type: Sequelize.STRING(255) },
      attributes: { type: Sequelize.JSONB, allowNull: false, defaultValue: {} },
      show_contact: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      status: {
        type: Sequelize.ENUM('OPEN', 'CLAIMED', 'RETURNED', 'CLOSED'), allowNull: false, defaultValue: 'OPEN',
      },
      ...timestamps,
    });
    await queryInterface.addIndex('item_reports', ['status', 'type']);
    await queryInterface.addIndex('item_reports', ['created_at']);
    await queryInterface.addIndex('item_reports', ['user_id']);
    await queryInterface.addIndex('item_reports', ['category_id']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('item_reports');
    await queryInterface.dropTable('stored_files');
    await queryInterface.dropTable('categories');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_item_reports_type"');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_item_reports_status"');
  },
};
