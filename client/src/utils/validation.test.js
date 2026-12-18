import { describe, expect, it } from 'vitest';
import { NEW_PERSON, validateLend, validateRegistration } from './validation.js';

const today = '2026-03-10';
const valid = { itemId: 'i1', personId: 'p1', newPersonName: '', lentAt: '2026-03-10', dueAt: '2026-03-24' };

describe('validateLend', () => {
  it('accepts a complete form', () => {
    expect(validateLend(valid, today)).toEqual({});
  });

  it('requires an item and a person', () => {
    expect(validateLend({ ...valid, itemId: '', personId: '' }, today)).toMatchObject({
      itemId: expect.any(String),
      personId: expect.any(String),
    });
  });

  it('requires a name when lending to someone new', () => {
    expect(validateLend({ ...valid, personId: NEW_PERSON, newPersonName: '  ' }, today)).toHaveProperty('newPersonName');
    expect(validateLend({ ...valid, personId: NEW_PERSON, newPersonName: 'Riya' }, today)).toEqual({});
  });

  it('rejects a future lent date and a due date before it', () => {
    expect(validateLend({ ...valid, lentAt: '2026-03-11' }, today)).toHaveProperty('lentAt');
    expect(validateLend({ ...valid, lentAt: '2026-03-05', dueAt: '2026-03-04' }, today)).toHaveProperty('dueAt');
  });
});

describe('validateRegistration', () => {
  it('checks name, email and password length', () => {
    expect(validateRegistration({ name: 'A', email: 'nope', password: 'short' })).toEqual({
      name: expect.any(String),
      email: expect.any(String),
      password: expect.any(String),
    });
    expect(validateRegistration({ name: 'Asha', email: 'asha@example.com', password: 'longenough' })).toEqual({});
  });
});
