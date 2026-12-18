import { describe, expect, it } from 'vitest';
import { Loan } from '../src/models/Loan.js';
import { day, signUp } from './helpers.js';

describe('people', () => {
  it('creates, updates and validates people', async () => {
    const { auth } = await signUp();
    const created = await auth('post', '/api/people').send({ name: 'Riya', contact: 'riya@example.com' });
    expect(created.status).toBe(201);

    const updated = await auth('patch', `/api/people/${created.body.person._id}`).send({ notes: 'Lives nearby' });
    expect(updated.body.person.notes).toBe('Lives nearby');

    expect((await auth('post', '/api/people').send({ name: '' })).status).toBe(400);
    expect((await auth('post', '/api/people').send({ name: 'riya' })).status).toBe(409);
    expect((await auth('patch', `/api/people/${created.body.person._id}`).send({})).status).toBe(400);
  });

  it('calculates borrowing stats and reliability', async () => {
    const { auth } = await signUp();
    const person = (await auth('post', '/api/people').send({ name: 'Kabir' })).body.person;
    const lend = async (name, body) => {
      const item = (await auth('post', '/api/items').send({ name })).body.item;
      return (await auth('post', '/api/loans').send({ itemId: item._id, personId: person._id, ...body })).body.loan;
    };

    // Returned on time.
    const onTime = await lend('A', { lentAt: day(-5), dueAt: day(3) });
    await auth('patch', `/api/loans/${onTime._id}/return`).send({});
    // Returned late: due in the past, returned today.
    const late = await lend('B', { lentAt: day(-10), dueAt: day(-2) });
    await auth('patch', `/api/loans/${late._id}/return`).send({});
    // Still out and overdue.
    await lend('C', { lentAt: day(-10), dueAt: day(-1) });
    // Still out, not due yet.
    await lend('D', { dueAt: day(10) });

    const res = await auth('get', `/api/people/${person._id}`);
    expect(res.status).toBe(200);
    expect(res.body.person.stats).toEqual({
      total: 4,
      active: 2,
      overdue: 1,
      returned: 2,
      returnedOnTime: 1,
      reliability: 50,
    });
    expect(res.body.loans).toHaveLength(4);
    expect(res.body.loans[0].item.name).toBeTypeOf('string');
  });

  it('has no reliability score until something is returned', async () => {
    const { auth } = await signUp();
    await auth('post', '/api/people').send({ name: 'New friend' });
    const res = await auth('get', '/api/people');
    expect(res.body.people[0].stats.reliability).toBeNull();
  });

  it('blocks deleting someone who still has an item', async () => {
    const { auth } = await signUp();
    const item = (await auth('post', '/api/items').send({ name: 'Tent' })).body.item;
    const loan = (await auth('post', '/api/loans').send({ itemId: item._id, newPersonName: 'Dev', dueAt: day(2) })).body.loan;

    const blocked = await auth('delete', `/api/people/${loan.person._id}`);
    expect(blocked.status).toBe(409);

    await auth('patch', `/api/loans/${loan._id}/return`).send({});
    expect((await auth('delete', `/api/people/${loan.person._id}`)).status).toBe(204);
    expect(await Loan.countDocuments({ person: loan.person._id })).toBe(0);
  });
});
