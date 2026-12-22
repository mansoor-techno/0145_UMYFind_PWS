const claims = require('../services/claim.service');
const { ok, created } = require('../utils/response');
const { optionalId, parseId, readOption, readPage, readText } = require('../utils/requests');
const { CLAIM_STATUSES } = require('../utils/validators');

const claimId = (req) => parseId(req.params.id, 'Claim');

// CLM-7
const readFilters = (query) => ({
  q: readText(query.q),
  status: readOption(query.status, CLAIM_STATUSES),
  reportId: optionalId(query.reportId),
});

const list = async (req, res) => ok(
  res, await claims.list(readFilters(req.query), readPage(req.query.page), req.user),
);
const mine = async (req, res) => ok(
  res, await claims.mine(readFilters(req.query), readPage(req.query.page), req.user),
);
const getOne = async (req, res) => ok(res, { claim: await claims.get(claimId(req), req.user) });

// POST /api/reports/:id/claims
const create = async (req, res) => created(
  res,
  { claim: await claims.create(parseId(req.params.id, 'Report'), req.body, req.file, req.user) },
  'Claim submitted',
);
const update = async (req, res) => ok(
  res, { claim: await claims.update(claimId(req), req.body, req.file, req.user) }, 'Claim updated',
);

async function review(req, res) {
  const claim = await claims.review(claimId(req), req.body, req.user);
  return ok(res, { claim }, claim.status === 'APPROVED' ? 'Claim approved' : 'Claim rejected');
}

async function remove(req, res) {
  await claims.remove(claimId(req), req.user);
  return ok(res, null, 'Claim cancelled');
}

module.exports = { list, mine, getOne, create, update, review, remove };
