import { Item } from '../src/models/Item.js';
import { Loan } from '../src/models/Loan.js';
import { Person } from '../src/models/Person.js';
import { User } from '../src/models/User.js';
import { addDays, startOfDay } from '../src/utils/dates.js';

export const DEMO_USER = { name: 'Pallav', email: 'demo@boomerang.app', password: 'boomerang123' };

const ITEMS = [
  ['Dune', 'book', 'Hardcover, signed on the first page.'],
  ['Bosch cordless drill', 'tool', 'Comes with two batteries and the charger.'],
  ['Catan', 'game', 'Base game plus the Seafarers expansion.'],
  ['Kindle Paperwhite', 'electronics', ''],
  ['Cast iron skillet', 'kitchen', '12 inch. Please don’t soak it.'],
  ['Rain jacket', 'clothing', 'Navy, size M.'],
  ['Sapiens', 'book', ''],
  ['Mini projector', 'electronics', 'HDMI cable is in the pouch.'],
  ['Four-person tent', 'other', 'Poles bag has a small tear.'],
  ['Step ladder', 'tool', ''],
  ['The Pragmatic Programmer', 'book', '20th anniversary edition.'],
  ['Badminton rackets (pair)', 'other', ''],
];

const PEOPLE = [
  ['Aarav Mehta', 'aarav@example.com'],
  ['Riya Sharma', '+91 98200 11223'],
  ['Kabir Singh', ''],
  ['Neha Iyer', 'neha@example.com'],
  ['Dev Patel', ''],
];

/**
 * Loans relative to today, so the demo always shows a mix of overdue, due soon and returned.
 * [item index, person index, lent (days from today), due (days from today), returned (days from today) | null, condition]
 */
const LOANS = [
  [0, 0, -30, -6, null],
  [1, 1, -12, -2, null],
  [2, 2, -5, 3, null],
  [7, 3, -2, 12, null],
  [3, 0, -9, 5, null],
  [6, 1, -60, -40, -42, 'good'],
  [0, 3, -90, -70, -71, 'good'],
  [4, 2, -45, -38, -30, 'worn'],
  [8, 4, -120, -110, -108, 'damaged'],
  [9, 4, -20, -15, -16, 'good'],
  [10, 0, -75, -55, -50, 'good'],
  [1, 3, -35, -28, -28, 'good'],
];

/** Creates (or recreates) the demo account with realistic data. Returns the user. */
export async function seedDemo() {
  const existing = await User.findOne({ email: DEMO_USER.email });
  if (existing) {
    await Promise.all([
      Item.deleteMany({ owner: existing._id }),
      Person.deleteMany({ owner: existing._id }),
      Loan.deleteMany({ owner: existing._id }),
      existing.deleteOne(),
    ]);
  }

  const user = await User.create(DEMO_USER);
  const owner = user._id;
  const today = startOfDay();

  const items = await Item.insertMany(ITEMS.map(([name, category, notes]) => ({ owner, name, category, notes })));
  const people = await Person.insertMany(PEOPLE.map(([name, contact]) => ({ owner, name, contact })));

  await Loan.insertMany(
    LOANS.map(([itemIdx, personIdx, lent, due, returned, condition]) => ({
      owner,
      item: items[itemIdx]._id,
      person: people[personIdx]._id,
      lentAt: addDays(today, lent),
      dueAt: addDays(today, due),
      status: returned === null ? 'active' : 'returned',
      returnedAt: returned === null ? null : addDays(today, returned),
      returnCondition: returned === null ? null : condition,
    })),
  );

  return user;
}
