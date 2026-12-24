const reports = require('../services/report.service');
const ai = require('../services/ai.service');
const { ok, created } = require('../utils/response');
const { optionalId, parseId, readOption, readPage, readText } = require('../utils/requests');
const { isRealDate, REPORT_STATUSES, REPORT_TYPES } = require('../utils/validators');

const reportId = (req) => parseId(req.params.id, 'Report');
const readDate = (value) => (isRealDate(value) ? value : undefined);

// REP-10. Unknown filter values are ignored.
const readFilters = (query) => ({
  q: readText(query.q),
  type: readOption(query.type, REPORT_TYPES),
  status: readOption(query.status, REPORT_STATUSES),
  categoryId: optionalId(query.categoryId),
  from: readDate(query.from),
  to: readDate(query.to),
});

const list = async (req, res) => ok(
  res, await reports.list(readFilters(req.query), readPage(req.query.page), req.user),
);
const mine = async (req, res) => ok(
  res, await reports.mine(readFilters(req.query), readPage(req.query.page), req.user),
);
const getOne = async (req, res) => ok(res, { report: await reports.get(reportId(req), req.user) });
const create = async (req, res) => created(
  res, { report: await reports.create(req.body, req.file, req.user) }, 'Report created',
);
const suggest = async (req, res) => ok(res, { suggestion: await ai.suggestReport(req.file) }, 'Suggestion ready');
const update = async (req, res) => ok(
  res, { report: await reports.update(reportId(req), req.body, req.file, req.user) }, 'Report updated',
);
const changeStatus = async (req, res) => ok(
  res, { report: await reports.changeStatus(reportId(req), req.body.status, req.user) }, 'Status updated',
);

async function remove(req, res) {
  await reports.remove(reportId(req), req.user);
  return ok(res, null, 'Report deleted');
}

module.exports = { list, mine, getOne, create, suggest, update, changeStatus, remove };
