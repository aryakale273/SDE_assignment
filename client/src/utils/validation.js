import { todayISO } from './dates.js';

export const NEW_PERSON = '__new';

/** Lend form rules. They mirror the API's rules so people get instant feedback. */
export function validateLend(form, today = todayISO()) {
  const errors = {};
  if (!form.itemId) errors.itemId = 'Choose what you’re lending.';
  if (!form.personId) errors.personId = 'Choose who is borrowing it.';
  if (form.personId === NEW_PERSON && !form.newPersonName.trim()) errors.newPersonName = 'Enter their name.';
  if (!form.lentAt) errors.lentAt = 'Enter the date it went out.';
  else if (form.lentAt > today) errors.lentAt = 'This date can’t be in the future.';
  if (!form.dueAt) errors.dueAt = 'Enter a due date.';
  else if (form.lentAt && form.dueAt < form.lentAt) errors.dueAt = 'The due date can’t be before the lent date.';
  return errors;
}

export function validateRegistration({ name, email, password }) {
  const errors = {};
  if (name.trim().length < 2) errors.name = 'Name must be at least 2 characters.';
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) errors.email = 'Enter a valid email address.';
  if (password.length < 8) errors.password = 'Use at least 8 characters.';
  return errors;
}

export const DEMO_ACCOUNT = { email: 'demo@boomerang.app', password: 'boomerang123' };
