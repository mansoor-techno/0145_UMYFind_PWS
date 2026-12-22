module.exports = {
  async up(queryInterface, Sequelize) {
    const timestamps = {
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
    };

    await queryInterface.createTable('claim_requests', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      report_id: {
        type: Sequelize.INTEGER, allowNull: false, references: { model: 'item_reports', key: 'id' }, onDelete: 'CASCADE',
      },
      claimant_id: {
        type: Sequelize.INTEGER, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'RESTRICT',
      },
      proof_description: { type: Sequelize.TEXT, allowNull: false },
      proof_photo_url: { type: Sequelize.STRING(255) },
      contact_phone: { type: Sequelize.STRING(20), allowNull: false },
      status: {
        type: Sequelize.ENUM('PENDING', 'APPROVED', 'REJECTED'), allowNull: false, defaultValue: 'PENDING',
      },
      admin_note: { type: Sequelize.STRING(255) },
      reviewed_by: { type: Sequelize.INTEGER, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      reviewed_at: { type: Sequelize.DATE },
      ...timestamps,
    });
    await queryInterface.addIndex('claim_requests', ['status']);
    await queryInterface.addIndex('claim_requests', ['claimant_id']);
    // CLM-2: one PENDING claim per student per report, even when two requests arrive together.
    await queryInterface.addIndex('claim_requests', ['report_id', 'claimant_id'], {
      name: 'claim_requests_one_pending',
      unique: true,
      where: { status: 'PENDING' },
    });

    await queryInterface.createTable('saved_items', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      user_id: {
        type: Sequelize.INTEGER, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE',
      },
      report_id: {
        type: Sequelize.INTEGER, allowNull: false, references: { model: 'item_reports', key: 'id' }, onDelete: 'CASCADE',
      },
      note: { type: Sequelize.STRING(200), allowNull: false, defaultValue: '' },
      ...timestamps,
    });
    await queryInterface.addIndex('saved_items', ['user_id', 'report_id'], {
      name: 'saved_items_user_report_unique',
      unique: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('saved_items');
    await queryInterface.dropTable('claim_requests');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_claim_requests_status"');
  },
};
