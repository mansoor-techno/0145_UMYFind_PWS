const claims = require('../repositories/claim.repository');
const reports = require('../repositories/report.repository');
const { inTransaction } = require('../repositories/helpers');
const files = require('./file.service');
const { ApiError } = require('../utils/response');
const { toClaim } = require('../utils/serializers');
const { PAGE_SIZE, throwIfInvalid } = require('../utils/requests');
const { validateClaim, validateReview, toBool } = require('../utils/validators');

// CLM-10, SEC-8: only the claimant and admins. For anyone else the claim does not exist.
async function loadVisible(id, viewer) {
  const claim = await claims.findById(id);
  if (!claim || (viewer.role !== 'ADMIN' && claim.claimantId !== viewer.id)) throw new ApiError(404, 'Claim not found');
  return claim;
}

function readForm(body, file) {
  files.checkImage(file);
  const { errors, data } = validateClaim(body);
  throwIfInvalid(errors);
  return data;
}

async function search(filters, page, viewer) {
  const { rows, ...paging } = await claims.search(filters, page, PAGE_SIZE);
  return { claims: rows.map((claim) => toClaim(claim, viewer)), ...paging };
}

const list = (filters, page, viewer) => search({ ...filters, searchStudents: true }, page, viewer);
const mine = (filters, page, viewer) => search({ ...filters, claimantId: viewer.id }, page, viewer);
const get = async (id, viewer) => toClaim(await loadVisible(id, viewer), viewer);

/**
 * CLM-1 to CLM-3. The report row is locked, so a claim cannot slip in while an
 * admin is approving another one.
 */
async function create(reportId, body, file, viewer) {
  const claim = await inTransaction(async (transaction) => {
    const report = await reports.lockById(reportId, transaction);
    if (!report) throw new ApiError(404, 'Report not found');
    if (report.type !== 'FOUND') throw new ApiError(409, 'You can only claim found items');
    if (report.status !== 'OPEN') throw new ApiError(409, 'This report is no longer open for claims');
    if (report.userId === viewer.id) throw new ApiError(409, 'You cannot claim your own report');
    if (await claims.hasPending(reportId, viewer.id, transaction)) {
      throw new ApiError(409, 'You already have a pending claim on this report');
    }
    const data = readForm(body, file);
    const proofPhotoUrl = await files.store(file, transaction);
    return claims.create({ ...data, reportId, claimantId: viewer.id, proofPhotoUrl }, transaction);
  });
  return get(claim.id, viewer);
}

// CLM-5. removePhoto=true clears the proof photo; a new upload replaces it.
async function update(id, body, file, viewer) {
  const current = await loadVisible(id, viewer);
  if (current.status !== 'PENDING') throw new ApiError(409, 'Only pending claims can be edited');
  const data = readForm(body, file);
  await inTransaction(async (transaction) => {
    if (file || toBool(body.removePhoto)) {
      data.proofPhotoUrl = await files.store(file, transaction);
      await files.remove(current.proofPhotoUrl, transaction);
    }
    if (!(await claims.updatePending(id, data, transaction))) {
      throw new ApiError(409, 'Only pending claims can be edited');
    }
  });
  return get(id, viewer);
}

// CLM-6
async function remove(id, viewer) {
  const current = await loadVisible(id, viewer);
  await inTransaction(async (transaction) => {
    if (!(await claims.removePending(id, transaction))) {
      throw new ApiError(409, 'Only pending claims can be cancelled');
    }
    await files.remove(current.proofPhotoUrl, transaction);
  });
}

/**
 * CLM-8, CLM-9. Approving is one transaction: this claim becomes APPROVED, the report
 * CLAIMED and every other pending claim REJECTED. The report row is locked first, so
 * two admins can never approve two claims on the same item.
 */
async function review(id, body, viewer) {
  const claim = await loadVisible(id, viewer);
  const { errors, data } = validateReview(body);
  throwIfInvalid(errors, 'Please check the review');
  const reviewed = { reviewedBy: viewer.id, reviewedAt: new Date() };

  await inTransaction(async (transaction) => {
    const report = await reports.lockById(claim.reportId, transaction);
    const changed = await claims.updatePending(
      id, { status: data.decision, adminNote: data.note, ...reviewed }, transaction,
    );
    if (!changed) throw new ApiError(409, 'This claim was already reviewed');
    if (data.decision === 'REJECTED') return;

    if (report.status !== 'OPEN') {
      throw new ApiError(409, 'The report is no longer open, so this claim cannot be approved');
    }
    await reports.update(report.id, { status: 'CLAIMED' }, transaction);
    await claims.updateOtherPending(
      report.id, id, { status: 'REJECTED', adminNote: 'Another claim was approved', ...reviewed }, transaction,
    );
  });
  return get(id, viewer);
}

module.exports = { list, mine, get, create, update, remove, review };
