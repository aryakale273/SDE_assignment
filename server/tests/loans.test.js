import { describe, expect, it } from 'vitest';
import { Loan } from '../src/models/Loan.js';
import { Person } from '../src/models/Person.js';
import { day, signUp } from './helpers.js';

async function setup() {
  const user = await signUp();
  const item = (await user.auth('post', '/api/items').send({ name: 'Dune', category: 'book' })).body.item;
  const person = (await user.auth('post', '/api/people').send({ name: 'Aarav' })).body.person;
  return { ...user, item, person };
}

describe('lending', () => {
  it('lends an item and shows it as lent', async () => {
    const { auth, item, person } = await setup();

    const res = await auth('post', '/api/loans').send({ itemId: item._id, personId: person._id, dueAt: day(14), note: 'Enjoy' });
    expect(res.status).toBe(201);
    expect(res.body.loan).toMatchObject({
      status: 'active',
      isOverdue: false,
      note: 'Enjoy',
      item: { name: 'Dune' },
      person: { name: 'Aarav' },
    });
    expect(res.body.loan.dueAt.slice(0, 10)).toBe(day(14));

    const detail = await auth('get', `/api/items/${item._id}`);
    expect(detail.body.item.activeLoan.person.name).toBe('Aarav');
  });

  it('creates a new person on the fly, or reuses one with the same name', async () => {
    const { auth, user } = await setup();
    const a = (await auth('post', '/api/items').send({ name: 'Drill' })).body.item;
    const b = (await auth('post', '/api/items').send({ name: 'Tent' })).body.item;

    await auth('post', '/api/loans').send({ itemId: a._id, newPersonName: 'Kabir', dueAt: day(3) });
    await auth('post', '/api/loans').send({ itemId: b._id, newPersonName: 'kabir', dueAt: day(3) });

    expect(await Person.countDocuments({ owner: user._id, name: /kabir/i })).toBe(1);
  });

  it('will not lend an item that is already out', async () => {
    const { auth, item, person } = await setup();
    await auth('post', '/api/loans').send({ itemId: item._id, personId: person._id, dueAt: day(5) });

    const again = await auth('post', '/api/loans').send({ itemId: item._id, newPersonName: 'Someone else', dueAt: day(5) });
    expect(again.status).toBe(409);
    expect(again.body.error.message).toBe('Dune is already lent out.');
  });

  it('enforces one active loan per item at the database level, even for simultaneous requests', async () => {
    const { auth, item, person } = await setup();
    const send = () => auth('post', '/api/loans').send({ itemId: item._id, personId: person._id, dueAt: day(5) });

    const results = await Promise.all([send(), send(), send()]);
    const statuses = results.map((r) => r.status).sort();
    expect(statuses).toEqual([201, 409, 409]);
    expect(await Loan.countDocuments({ item: item._id, status: 'active' })).toBe(1);
  });

  it('validates dates and person choice', async () => {
    const { auth, item, person } = await setup();
    const post = (body) => auth('post', '/api/loans').send({ itemId: item._id, ...body });

    expect((await post({ personId: person._id, dueAt: '31-01-2026' })).status).toBe(400);
    expect((await post({ personId: person._id, dueAt: '2026-02-30' })).status).toBe(400);
    expect((await post({ personId: person._id, lentAt: day(1), dueAt: day(5) })).body.error.message).toBe(
      'Lent date can’t be in the future.',
    );
    expect((await post({ personId: person._id, lentAt: day(-3), dueAt: day(-4) })).body.error.message).toBe(
      'Due date can’t be before the lent date.',
    );
    expect((await post({ dueAt: day(5) })).status).toBe(400); // no person at all
    expect((await post({ personId: person._id, newPersonName: 'Both', dueAt: day(5) })).status).toBe(400);
  });

  it('can log a past loan, which is overdue if its due day has passed', async () => {
    const { auth, item, person } = await setup();
    const res = await auth('post', '/api/loans').send({ itemId: item._id, personId: person._id, lentAt: day(-20), dueAt: day(-1) });
    expect(res.status).toBe(201);
    expect(res.body.loan.isOverdue).toBe(true);

    const overdue = await auth('get', '/api/loans?status=overdue');
    expect(overdue.body.loans).toHaveLength(1);
  });

  it('a loan due today is not overdue yet', async () => {
    const { auth, item, person } = await setup();
    const res = await auth('post', '/api/loans').send({ itemId: item._id, personId: person._id, lentAt: day(-3), dueAt: day(0) });
    expect(res.body.loan.isOverdue).toBe(false);
  });

  it('returns an item once, recording its condition', async () => {
    const { auth, item, person } = await setup();
    const loan = (await auth('post', '/api/loans').send({ itemId: item._id, personId: person._id, dueAt: day(5) })).body.loan;

    const returned = await auth('patch', `/api/loans/${loan._id}/return`).send({ condition: 'worn', returnNote: 'Cover bent' });
    expect(returned.status).toBe(200);
    expect(returned.body.loan).toMatchObject({ status: 'returned', returnCondition: 'worn', returnNote: 'Cover bent' });
    expect(returned.body.loan.returnedAt).toBeTruthy();

    const twice = await auth('patch', `/api/loans/${loan._id}/return`).send({});
    expect(twice.status).toBe(409);

    // Once returned, the item can be lent again.
    const relend = await auth('post', '/api/loans').send({ itemId: item._id, newPersonName: 'Neha', dueAt: day(5) });
    expect(relend.status).toBe(201);
  });

  it('extends a due date only forwards and only for active loans', async () => {
    const { auth, item, person } = await setup();
    const loan = (await auth('post', '/api/loans').send({ itemId: item._id, personId: person._id, dueAt: day(5) })).body.loan;

    const earlier = await auth('patch', `/api/loans/${loan._id}/extend`).send({ dueAt: day(4) });
    expect(earlier.status).toBe(400);

    const later = await auth('patch', `/api/loans/${loan._id}/extend`).send({ dueAt: day(10) });
    expect(later.status).toBe(200);
    expect(later.body.loan.extensions).toBe(1);
    expect(later.body.loan.dueAt.slice(0, 10)).toBe(day(10));

    await auth('patch', `/api/loans/${loan._id}/return`).send({});
    expect((await auth('patch', `/api/loans/${loan._id}/extend`).send({ dueAt: day(20) })).status).toBe(409);
  });

  it('does not let one user touch another user’s loans or lend their items', async () => {
    const owner = await setup();
    const loan = (await owner.auth('post', '/api/loans').send({ itemId: owner.item._id, personId: owner.person._id, dueAt: day(5) })).body.loan;
    const other = await signUp();

    expect((await other.auth('patch', `/api/loans/${loan._id}/return`).send({})).status).toBe(404);
    expect((await other.auth('post', '/api/loans').send({ itemId: owner.item._id, newPersonName: 'X', dueAt: day(5) })).status).toBe(404);
    expect((await other.auth('get', '/api/loans')).body.loans).toHaveLength(0);
  });

  it('summarises what is out, overdue and due this week', async () => {
    const { auth, person } = await setup();
    const make = async (name) => (await auth('post', '/api/items').send({ name })).body.item._id;

    await auth('post', '/api/loans').send({ itemId: await make('A'), personId: person._id, lentAt: day(-10), dueAt: day(-2) });
    await auth('post', '/api/loans').send({ itemId: await make('B'), newPersonName: 'Riya', dueAt: day(3) });
    await auth('post', '/api/loans').send({ itemId: await make('C'), newPersonName: 'Riya', dueAt: day(30) });

    const res = await auth('get', '/api/loans/summary');
    expect(res.status).toBe(200);
    expect(res.body.counts).toEqual({ items: 4, out: 3, borrowers: 2, overdue: 1, dueThisWeek: 1 });
    expect(res.body.active.map((l) => l.item.name)).toEqual(['A', 'B', 'C']); // soonest due first
  });
});
