const {
  PNG, CLAIM, as, useDatabase, loginAdmin, createStudent, createReport, postClaim, createClaim,
} = require('../setup/helpers');

useDatabase();
let admin; let finder; let siti; let budi; let report;
beforeAll(async () => {
  [admin, finder, siti, budi] = [await loginAdmin(), await createStudent(), await createStudent(), await createStudent()];
});
beforeEach(async () => { report = await createReport(finder, { type: 'FOUND' }); });

const review = (session, id, body) => as(session).patch(`/api/claims/${id}/review`).send(body);
const getClaim = async (session, id) => (await as(session).get(`/api/claims/${id}`)).body.data.claim;
const getReport = async (id) => (await as(admin).get(`/api/reports/${id}`)).body.data.report;

describe('submit (CLM-1 to CLM-3)', () => {
  test('a student claims a found item with a proof photo', async () => {
    const res = await as(siti).post(`/api/reports/${report.id}/claims`).field(CLAIM).attach('photo', PNG, 'p.png');
    expect(res.status).toBe(201);
    expect(res.body.data.claim).toMatchObject({ status: 'PENDING', pickupLocation: null, isOwner: true });
    expect(res.body.data.claim.proofPhotoUrl).toMatch(/^\/uploads\/[0-9a-f]{32}\.png$/);
  });

  test('refuses lost items, own reports, admins and short proof', async () => {
    const lost = await createReport(finder);
    await postClaim(siti, lost.id).expect(409);
    await postClaim(finder, report.id).expect(409);
    await postClaim(admin, report.id).expect(403);
    await postClaim(siti, 999999).expect(404);
    await postClaim(siti, report.id, { ...CLAIM, proofDescription: 'mine' }).expect(400);
  });

  test('allows one pending claim per student, even for simultaneous requests', async () => {
    const statuses = (await Promise.all([1, 2, 3].map(() => postClaim(siti, report.id)))).map((r) => r.status);
    expect(statuses.sort()).toEqual([201, 409, 409]);
  });
});

describe('privacy (CLM-10)', () => {
  test('the finder sees the number of claims but not the claim', async () => {
    const claim = await createClaim(siti, report.id);
    await as(finder).get(`/api/claims/${claim.id}`).expect(404);
    await as(budi).get(`/api/claims/${claim.id}`).expect(404);
    await as(siti).get('/api/claims').expect(403);
    expect((await as(finder).get(`/api/reports/${report.id}`)).body.data.report.claimCount).toBe(1);
  });
});

describe('edit and cancel (CLM-5, CLM-6)', () => {
  test('the claimant edits and cancels while pending', async () => {
    const claim = await createClaim(siti, report.id);
    const url = `/api/claims/${claim.id}`;
    await as(budi).put(url).send(CLAIM).expect(404);
    const res = await as(siti).put(url).send({ ...CLAIM, contactPhone: '089999999999' });
    expect(res.body.data.claim.contactPhone).toBe('089999999999');
    await as(siti).delete(url).expect(200);
    await as(siti).get(url).expect(404);
  });

  test('a reviewed claim cannot be changed', async () => {
    const claim = await createClaim(siti, report.id);
    await review(admin, claim.id, { decision: 'REJECTED', note: 'Wrong colour' }).expect(200);
    await as(siti).put(`/api/claims/${claim.id}`).send(CLAIM).expect(409);
    await as(siti).delete(`/api/claims/${claim.id}`).expect(409);
  });
});

describe('review (CLM-8, CLM-9, CLM-11)', () => {
  test('approving claims the report, rejects the others and shows the pickup place', async () => {
    const [first, second] = [await createClaim(siti, report.id), await createClaim(budi, report.id)];
    await review(siti, first.id, { decision: 'APPROVED' }).expect(403);
    await review(admin, first.id, { decision: 'APPROVED', note: 'Name matches' }).expect(200);

    expect(await getClaim(siti, first.id)).toMatchObject({
      status: 'APPROVED', adminNote: 'Name matches', pickupLocation: 'Security post', reviewerName: 'UMYFind Admin',
    });
    expect(await getClaim(budi, second.id)).toMatchObject({
      status: 'REJECTED', adminNote: 'Another claim was approved', pickupLocation: null,
    });
    expect((await getReport(report.id)).status).toBe('CLAIMED');

    await review(admin, first.id, { decision: 'REJECTED', note: 'x' }).expect(409);
    await postClaim(budi, report.id).expect(409);
    await as(finder).delete(`/api/reports/${report.id}`).expect(409);
    await as(admin).patch(`/api/reports/${report.id}/status`).send({ status: 'RETURNED' }).expect(200);
  });

  test('two admins approving at once leave exactly one approved claim', async () => {
    const [first, second] = [await createClaim(siti, report.id), await createClaim(budi, report.id)];
    const results = await Promise.all([first, second].map((c) => review(admin, c.id, { decision: 'APPROVED' })));
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect((await getReport(report.id)).approvedClaimCount).toBe(1);
  });

  test('a claim on a closed report cannot be approved and stays pending', async () => {
    const claim = await createClaim(siti, report.id);
    await as(admin).patch(`/api/reports/${report.id}/status`).send({ status: 'CLOSED' }).expect(200);
    await review(admin, claim.id, { decision: 'APPROVED' }).expect(409);
    expect((await getClaim(siti, claim.id)).status).toBe('PENDING');
  });

  test('rejecting needs a note', async () => {
    const claim = await createClaim(siti, report.id);
    const res = await review(admin, claim.id, { decision: 'REJECTED' });
    expect(res.status).toBe(400);
    expect(res.body.errors).toHaveProperty('note');
  });
});

test('search (CLM-7): admin by student or title, student by title', async () => {
  const item = await createReport(finder, { type: 'FOUND', title: 'Purple headphones' });
  await createClaim(siti, item.id);
  const total = async (session, url, query) => (await as(session).get(url).query(query)).body.data.total;
  expect(await total(admin, '/api/claims', { q: 'purple', status: 'PENDING' })).toBe(1);
  expect(await total(admin, '/api/claims', { q: siti.user.nim, reportId: item.id })).toBe(1);
  expect(await total(siti, '/api/claims/mine', { q: 'purple' })).toBe(1);
  expect(await total(budi, '/api/claims/mine', { q: 'purple' })).toBe(0);
});
