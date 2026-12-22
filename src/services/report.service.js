const reports = require('../repositories/report.repository');
const categories = require('../repositories/category.repository');
const claims = require('../repositories/claim.repository');
const { inTransaction } = require('../repositories/helpers');
const files = require('./file.service');
const { ApiError } = require('../utils/response');
const { toReport } = require('../utils/serializers');
const { PAGE_SIZE, optionalId, throwIfInvalid } = require('../utils/requests');
const { validateReport, REPORT_STATUSES } = require('../utils/validators');

// DSH-4: the only status changes an admin may make. CLAIMED is set only by
// approving a claim (CLM-9).
const ALLOWED_TRANSITIONS = {
  OPEN: ['CLOSED'],
  CLOSED: ['OPEN'],
  CLAIMED: ['RETURNED'],
  RETURNED: [],
};

const isAdmin = (user) => user.role === 'ADMIN';

async function load(id) {
  const report = await reports.findById(id);
  if (!report) throw new ApiError(404, 'Report not found');
  return report;
}

async function readForm(body, file, existingPhotoUrl) {
  files.checkImage(file);
  const categoryId = optionalId(body.categoryId);
  const category = categoryId ? await categories.findById(categoryId) : null;
  const { errors, data } = validateReport(body, category, { hasPhoto: Boolean(file || existingPhotoUrl) });
  throwIfInvalid(errors);
  return data;
}

async function search(filters, page, viewer) {
  const { rows, ...paging } = await reports.search(filters, page, PAGE_SIZE);
  return { reports: rows.map((report) => toReport(report, viewer)), ...paging };
}

// REP-6, REP-10. Admins also see CLOSED reports; students only when they filter for them.
const list = (filters, page, viewer) => search({ ...filters, includeClosed: isAdmin(viewer) }, page, viewer);

// REP-11
const mine = (filters, page, viewer) => search({ ...filters, userId: viewer.id, includeClosed: true }, page, viewer);

const get = async (id, viewer) => toReport(await load(id), viewer);

// REP-1 to REP-5
async function create(body, file, viewer) {
  const data = await readForm(body, file, null);
  const report = await inTransaction(async (transaction) => {
    const photoUrl = await files.store(file, transaction);
    return reports.create({ ...data, userId: viewer.id, photoUrl }, transaction);
  });
  return get(report.id, viewer);
}

// REP-8: the owner while the report is OPEN, or an admin.
async function update(id, body, file, viewer) {
  const current = await load(id);
  if (current.userId !== viewer.id && !isAdmin(viewer)) throw new ApiError(403, 'You can only edit your own reports');
  if (!isAdmin(viewer) && current.status !== 'OPEN') throw new ApiError(409, 'Only open reports can be edited');
  const data = await readForm(body, file, current.photoUrl);
  await inTransaction(async (transaction) => {
    if (file) {
      data.photoUrl = await files.store(file, transaction);
      await files.remove(current.photoUrl, transaction);
    }
    await reports.update(id, data, transaction);
  });
  return get(id, viewer);
}

// REP-9, DSH-3. The report's claims and saved items are deleted by ON DELETE CASCADE.
async function remove(id, viewer) {
  const current = await load(id);
  if (current.userId !== viewer.id && !isAdmin(viewer)) throw new ApiError(403, 'You can only delete your own reports');
  await inTransaction(async (transaction) => {
    await reports.lockById(id, transaction);
    if (!isAdmin(viewer) && (await claims.countApproved(id, transaction)) > 0) {
      throw new ApiError(409, 'This report has an approved claim and cannot be deleted');
    }
    const proofPhotos = await claims.proofPhotosForReport(id, transaction);
    await reports.remove(id, transaction);
    await files.remove([current.photoUrl, ...proofPhotos], transaction);
  });
}

// DSH-4
async function changeStatus(id, status, viewer) {
  const next = String(status || '').toUpperCase();
  await load(id);
  if (!REPORT_STATUSES.includes(next)) {
    throwIfInvalid({ status: 'Choose OPEN, CLOSED or RETURNED' }, 'Please check the status');
  }
  await inTransaction(async (transaction) => {
    const report = await reports.lockById(id, transaction);
    if (!report) throw new ApiError(404, 'Report not found');
    if (!ALLOWED_TRANSITIONS[report.status].includes(next)) {
      throw new ApiError(409, `A ${report.status} report cannot be changed to ${next}`);
    }
    await reports.update(id, { status: next }, transaction);
  });
  return get(id, viewer);
}

module.exports = { list, mine, get, create, update, remove, changeStatus };
