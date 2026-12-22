const statsRepository = require('../repositories/stats.repository');
const reports = require('../repositories/report.repository');
const { toReport } = require('../utils/serializers');

// DSH-1, DSH-2: counters and the five newest reports.
async function stats(viewer) {
  const [counts, newest] = await Promise.all([
    statsRepository.dashboardCounts(),
    reports.search({ includeClosed: true }, 1, 5),
  ]);
  return { ...counts, newestReports: newest.rows.map((report) => toReport(report, viewer)) };
}

module.exports = { stats };
