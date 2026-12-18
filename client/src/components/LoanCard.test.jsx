import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../test/renderWithProviders.jsx';
import { addDaysISO, todayISO } from '../utils/dates.js';
import { LoanCard } from './LoanCard.jsx';

const loan = (dueInDays) => ({
  _id: 'l1',
  item: { _id: 'i1', name: 'Dune', category: 'book' },
  person: { _id: 'p1', name: 'Aarav Mehta' },
  lentAt: `${addDaysISO(todayISO(), -10)}T00:00:00.000Z`,
  dueAt: `${addDaysISO(todayISO(), dueInDays)}T00:00:00.000Z`,
  extensions: 0,
  note: 'Signed copy',
});

describe('<LoanCard>', () => {
  it('shows the item, borrower, note and links', () => {
    renderWithProviders(<LoanCard loan={loan(5)} />);
    expect(screen.getByRole('link', { name: 'Dune' })).toHaveAttribute('href', '/shelf/i1');
    expect(screen.getByRole('link', { name: 'Aarav Mehta' })).toHaveAttribute('href', '/people/p1');
    expect(screen.getByText('“Signed copy”')).toBeInTheDocument();
    expect(screen.getByText('Due in 5 days')).toBeInTheDocument();
  });

  it('stamps overdue loans', () => {
    renderWithProviders(<LoanCard loan={loan(-3)} />);
    expect(screen.getByText('3 days overdue')).toBeInTheDocument();
    expect(screen.getByRole('article')).toHaveClass('overdue');
  });

  it('can hide the borrower row (used on the person page)', () => {
    renderWithProviders(<LoanCard loan={loan(5)} showPerson={false} />);
    expect(screen.queryByText('Aarav Mehta')).not.toBeInTheDocument();
  });
});
