import { describe, expect, it } from 'vitest';
import { addDays, isOverdue, startOfDay } from '../src/utils/dates.js';

describe('date rules', () => {
  const now = new Date('2026-03-10T15:30:00.000Z');

  it('startOfDay truncates to UTC midnight', () => {
    expect(startOfDay(now).toISOString()).toBe('2026-03-10T00:00:00.000Z');
  });

  it('a loan is overdue only after its due day ends', () => {
    const loan = (due) => ({ status: 'active', dueAt: new Date(due) });
    expect(isOverdue(loan('2026-03-10'), now)).toBe(false); // due today
    expect(isOverdue(loan('2026-03-09'), now)).toBe(true); // due yesterday
    expect(isOverdue({ ...loan('2026-03-01'), status: 'returned' }, now)).toBe(false);
  });

  it('addDays moves by whole days', () => {
    expect(addDays('2026-03-10T00:00:00.000Z', -10).toISOString()).toBe('2026-02-28T00:00:00.000Z');
  });
});
