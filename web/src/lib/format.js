const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const dayTime = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
});

// "2026-12-20" is a calendar day, so it is read in local time and never shifts.
export const formatDay = (value) => (value ? day.format(new Date(value.length === 10 ? `${value}T00:00` : value)) : '');
export const formatTime = (value) => (value ? dayTime.format(new Date(value)) : '');
export const plural = (count, word, many = `${word}s`) => `${count} ${count === 1 ? word : many}`;
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());

export const TYPES = { LOST: 'Lost', FOUND: 'Found' };
export const REPORT_STATUS = { OPEN: 'Open', CLAIMED: 'Claimed', RETURNED: 'Returned', CLOSED: 'Closed' };
export const CLAIM_STATUS = { PENDING: 'Pending', APPROVED: 'Approved', REJECTED: 'Rejected' };
