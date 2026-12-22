const { QueryTypes } = require('sequelize');
const { sequelize } = require('../models');

// DSH-1. "This month" is the current month on campus (WIB).
async function dashboardCounts() {
  const [counts] = await sequelize.query(`
    SELECT
      (SELECT COUNT(*)::int FROM item_reports) AS "totalReports",
      (SELECT COUNT(*)::int FROM item_reports WHERE type = 'LOST' AND status = 'OPEN') AS "openLost",
      (SELECT COUNT(*)::int FROM item_reports WHERE type = 'FOUND' AND status = 'OPEN') AS "openFound",
      (SELECT COUNT(*)::int FROM claim_requests WHERE status = 'PENDING') AS "pendingClaims",
      (SELECT COUNT(*)::int FROM item_reports
        WHERE status = 'RETURNED'
          AND updated_at >= date_trunc('month', NOW() AT TIME ZONE 'Asia/Jakarta') AT TIME ZONE 'Asia/Jakarta'
      ) AS "returnedThisMonth",
      (SELECT COUNT(*)::int FROM users WHERE role = 'STUDENT') AS "totalStudents"`,
  { type: QueryTypes.SELECT });
  return counts;
}

module.exports = { dashboardCounts };
