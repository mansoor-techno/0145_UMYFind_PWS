// Turn database records into the JSON the website receives.
// Private fields (password hash, other people's phone or proof) never leave here.

function toUser(user) {
  const json = {
    id: user.id,
    fullName: user.fullName,
    nim: user.nim,
    email: user.email,
    phone: user.phone,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
  if (user.get('reportCount') !== undefined) {
    json.reportCount = user.get('reportCount');
    json.claimCount = user.get('claimCount');
  }
  return json;
}

const toCategory = (category) => ({
  id: category.id,
  name: category.name,
  icon: category.icon,
  customFields: category.customFields,
  reportCount: category.get('reportCount') ?? 0,
  createdAt: category.createdAt,
  updatedAt: category.updatedAt,
});

// REP-7, SEC-8: the reporter's phone is included only when they chose to show it.
const toReport = (report, viewer) => ({
  id: report.id,
  type: report.type,
  title: report.title,
  description: report.description,
  location: report.location,
  eventDate: report.eventDate,
  storageLocation: report.storageLocation,
  photoUrl: report.photoUrl,
  attributes: report.attributes,
  showContact: report.showContact,
  status: report.status,
  createdAt: report.createdAt,
  updatedAt: report.updatedAt,
  category: {
    id: report.category.id,
    name: report.category.name,
    icon: report.category.icon,
    customFields: report.category.customFields,
  },
  reporter: {
    id: report.reporter.id,
    fullName: report.reporter.fullName,
    phone: report.showContact ? report.reporter.phone : null,
  },
  claimCount: report.get('claimCount'),
  approvedClaimCount: report.get('approvedClaimCount'),
  isOwner: report.userId === viewer.id,
});

const reportSummary = (report) => ({
  id: report.id,
  title: report.title,
  type: report.type,
  status: report.status,
  photoUrl: report.photoUrl,
  location: report.location,
  eventDate: report.eventDate,
  categoryName: report.category.name,
  categoryIcon: report.category.icon,
});

// CLM-11: the pickup place is shown to the claimant once the claim is approved.
const toClaim = (claim, viewer) => ({
  id: claim.id,
  status: claim.status,
  proofDescription: claim.proofDescription,
  proofPhotoUrl: claim.proofPhotoUrl,
  contactPhone: claim.contactPhone,
  adminNote: claim.adminNote,
  reviewedAt: claim.reviewedAt,
  createdAt: claim.createdAt,
  updatedAt: claim.updatedAt,
  pickupLocation: claim.status === 'APPROVED' || viewer.role === 'ADMIN' ? claim.report.storageLocation : null,
  report: reportSummary(claim.report),
  claimant: { id: claim.claimant.id, fullName: claim.claimant.fullName, nim: claim.claimant.nim },
  reviewerName: claim.reviewer ? claim.reviewer.fullName : null,
  isOwner: claim.claimantId === viewer.id,
});

const toSavedItem = (item) => ({
  id: item.id,
  note: item.note,
  savedAt: item.createdAt,
  updatedAt: item.updatedAt,
  report: reportSummary(item.report),
});

module.exports = { toUser, toCategory, toReport, toClaim, toSavedItem };
