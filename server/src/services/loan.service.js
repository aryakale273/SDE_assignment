import { Item } from '../models/Item.js';
import { Loan } from '../models/Loan.js';
import { Person } from '../models/Person.js';
import { AppError } from '../utils/AppError.js';
import { addDays, startOfDay } from '../utils/dates.js';

const POPULATE = [
  { path: 'item', select: 'name category' },
  { path: 'person', select: 'name contact' },
];

/** Finds an existing person by name (case-insensitive) or creates them. */
async function findOrCreatePerson(owner, name) {
  const existing = await Person.findOne({ owner, name }).collation({ locale: 'en', strength: 2 });
  return existing ?? Person.create({ owner, name });
}

/**
 * Lends an item to a person.
 * Rules: the item and person must belong to the user, the lent date can't be in the future,
 * the due date can't be before the lent date, and the item must not already be out.
 */
export async function createLoan(owner, { itemId, personId, newPersonName, lentAt, dueAt, note }) {
  const item = await Item.findOne({ _id: itemId, owner });
  if (!item) throw AppError.notFound('Item');

  const today = startOfDay();
  const lentDay = lentAt ?? today;
  if (lentDay > today) throw AppError.badRequest('Lent date can’t be in the future.');
  if (dueAt < lentDay) throw AppError.badRequest('Due date can’t be before the lent date.');

  // Friendly check first; the unique partial index on Loan is the real guarantee.
  const alreadyOut = await Loan.exists({ item: item._id, status: 'active' });
  if (alreadyOut) throw AppError.conflict(`${item.name} is already lent out.`);

  let person;
  if (personId) {
    person = await Person.findOne({ _id: personId, owner });
    if (!person) throw AppError.notFound('Person');
  } else {
    person = await findOrCreatePerson(owner, newPersonName);
  }

  const loan = await Loan.create({
    owner,
    item: item._id,
    person: person._id,
    lentAt: lentDay,
    dueAt,
    note: note ?? '',
  });
  return loan.populate(POPULATE);
}

/** Lists loans. "overdue" is not stored; it is active loans whose due day has passed. */
export async function listLoans(owner, { status, personId, itemId } = {}) {
  const filter = { owner };
  if (personId) filter.person = personId;
  if (itemId) filter.item = itemId;

  if (status === 'overdue') {
    filter.status = 'active';
    filter.dueAt = { $lt: startOfDay() };
  } else if (status) {
    filter.status = status;
  }

  const sort = status === 'returned' ? { returnedAt: -1 } : { status: 1, dueAt: 1 };
  return Loan.find(filter).sort(sort).populate(POPULATE);
}

/**
 * Marks a loan as returned. The update only matches ACTIVE loans, so two clicks on
 * "Mark returned" can never return the same loan twice.
 */
export async function returnLoan(owner, loanId, { condition, returnNote }) {
  const loan = await Loan.findOneAndUpdate(
    { _id: loanId, owner, status: 'active' },
    {
      status: 'returned',
      returnedAt: new Date(),
      returnCondition: condition,
      returnNote: returnNote ?? '',
    },
    { new: true, runValidators: true },
  ).populate(POPULATE);

  if (loan) return loan;
  const exists = await Loan.exists({ _id: loanId, owner });
  throw exists ? AppError.conflict('This loan has already been returned.') : AppError.notFound('Loan');
}

/** Pushes the due date later. The new date must be after the current one and not in the past. */
export async function extendLoan(owner, loanId, { dueAt }) {
  const loan = await Loan.findOne({ _id: loanId, owner });
  if (!loan) throw AppError.notFound('Loan');
  if (loan.status !== 'active') throw AppError.conflict('Only items that are still out can be extended.');
  if (dueAt <= startOfDay(loan.dueAt)) {
    throw AppError.badRequest('The new due date must be later than the current one.');
  }
  if (dueAt < startOfDay()) throw AppError.badRequest('The new due date can’t be in the past.');

  loan.dueAt = dueAt;
  loan.extensions += 1;
  await loan.save();
  return loan.populate(POPULATE);
}

/** Everything the Ledger (home) screen needs, in one request. */
export async function getSummary(owner) {
  const today = startOfDay();
  const weekAhead = addDays(today, 7);

  const [itemCount, active, recentReturns] = await Promise.all([
    Item.countDocuments({ owner }),
    Loan.find({ owner, status: 'active' }).sort({ dueAt: 1 }).populate(POPULATE),
    Loan.find({ owner, status: 'returned' }).sort({ returnedAt: -1 }).limit(6).populate(POPULATE),
  ]);

  const overdue = active.filter((loan) => loan.dueAt < today);
  const dueThisWeek = active.filter((loan) => loan.dueAt >= today && loan.dueAt <= weekAhead);
  const borrowers = new Set(active.map((loan) => loan.person?._id.toString()));

  return {
    counts: {
      items: itemCount,
      out: active.length,
      borrowers: borrowers.size,
      overdue: overdue.length,
      dueThisWeek: dueThisWeek.length,
    },
    active,
    recentReturns,
  };
}
