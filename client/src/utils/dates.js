/**
 * Dates are calendar days stored as UTC midnight by the API, so all formatting and maths
 * here uses UTC. That keeps "due 12 Dec" the same on the client and the server.
 */
const DAY_MS = 86_400_000;

export function todayISO(now = new Date()) {
  return new Date(now).toISOString().slice(0, 10);
}

export function addDaysISO(iso, days) {
  return new Date(new Date(`${iso}T00:00:00Z`).getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

/** Whole days from today until the date (negative when it is in the past). */
export function daysUntil(date, now = new Date()) {
  const target = Date.parse(`${String(date).slice(0, 10)}T00:00:00Z`);
  const today = Date.parse(`${todayISO(now)}T00:00:00Z`);
  return Math.round((target - today) / DAY_MS);
}

export function formatDate(date, now = new Date()) {
  const d = new Date(date);
  const sameYear = d.getUTCFullYear() === new Date(now).getUTCFullYear();
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
    timeZone: 'UTC',
  });
}

/** Plain-language due status, e.g. "Due tomorrow" or "3 days overdue". */
export function dueLabel(dueAt, now = new Date()) {
  const days = daysUntil(dueAt, now);
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  if (days > 1) return `Due in ${days} days`;
  if (days === -1) return '1 day overdue';
  return `${-days} days overdue`;
}

/** "ok" | "soon" (within 3 days) | "overdue" – drives colour on loan cards. */
export function dueTone(dueAt, now = new Date()) {
  const days = daysUntil(dueAt, now);
  if (days < 0) return 'overdue';
  if (days <= 3) return 'soon';
  return 'ok';
}

export function wasReturnedLate(loan) {
  return Boolean(loan.returnedAt) && loan.returnedAt.slice(0, 10) > loan.dueAt.slice(0, 10);
}
