/**
 * Dates in Boomerang are calendar days. The client sends "YYYY-MM-DD", which JavaScript
 * parses as UTC midnight, so every comparison here is done in UTC to stay consistent.
 */
const DAY_MS = 24 * 60 * 60 * 1000;

/** UTC midnight of the given date. */
export function startOfDay(date = new Date()) {
  const d = new Date(date);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

export function addDays(date, days) {
  return new Date(new Date(date).getTime() + days * DAY_MS);
}

/** A loan is overdue once its due day has fully passed and it is still out. */
export function isOverdue(loan, now = new Date()) {
  return loan.status === 'active' && startOfDay(loan.dueAt) < startOfDay(now);
}
