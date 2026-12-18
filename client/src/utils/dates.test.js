import { describe, expect, it } from 'vitest';
import { addDaysISO, daysUntil, dueLabel, dueTone, formatDate, wasReturnedLate } from './dates.js';

const now = new Date('2026-03-10T18:00:00Z');

describe('date helpers', () => {
  it('counts whole calendar days until a due date', () => {
    expect(daysUntil('2026-03-10T00:00:00.000Z', now)).toBe(0);
    expect(daysUntil('2026-03-13T00:00:00.000Z', now)).toBe(3);
    expect(daysUntil('2026-03-07T00:00:00.000Z', now)).toBe(-3);
  });

  it('describes due status in plain words', () => {
    expect(dueLabel('2026-03-10', now)).toBe('Due today');
    expect(dueLabel('2026-03-11', now)).toBe('Due tomorrow');
    expect(dueLabel('2026-03-20', now)).toBe('Due in 10 days');
    expect(dueLabel('2026-03-09', now)).toBe('1 day overdue');
    expect(dueLabel('2026-03-01', now)).toBe('9 days overdue');
  });

  it('picks a tone for colour coding', () => {
    expect(dueTone('2026-03-09', now)).toBe('overdue');
    expect(dueTone('2026-03-13', now)).toBe('soon');
    expect(dueTone('2026-03-14', now)).toBe('ok');
  });

  it('adds days across month boundaries', () => {
    expect(addDaysISO('2026-02-27', 3)).toBe('2026-03-02');
  });

  it('shows the year only for other years', () => {
    expect(formatDate('2026-03-10T00:00:00.000Z', now)).toBe('10 Mar');
    expect(formatDate('2025-12-31T00:00:00.000Z', now)).toBe('31 Dec 2025');
  });

  it('treats a return on the due day as on time', () => {
    const loan = { dueAt: '2026-03-10T00:00:00.000Z' };
    expect(wasReturnedLate({ ...loan, returnedAt: '2026-03-10T21:00:00.000Z' })).toBe(false);
    expect(wasReturnedLate({ ...loan, returnedAt: '2026-03-11T08:00:00.000Z' })).toBe(true);
  });
});
