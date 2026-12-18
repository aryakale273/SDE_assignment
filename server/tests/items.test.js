import { describe, expect, it } from 'vitest';
import { Loan } from '../src/models/Loan.js';
import { day, signUp } from './helpers.js';

describe('items', () => {
  it('creates, lists, updates and deletes an item', async () => {
    const { auth } = await signUp();

    const created = await auth('post', '/api/items').send({ name: '  Dune ', category: 'book', notes: 'Hardcover' });
    expect(created.status).toBe(201);
    expect(created.body.item).toMatchObject({ name: 'Dune', category: 'book', notes: 'Hardcover' });
    const id = created.body.item._id;

    const list = await auth('get', '/api/items');
    expect(list.body.items).toHaveLength(1);
    expect(list.body.items[0].activeLoan).toBeNull();

    const updated = await auth('patch', `/api/items/${id}`).send({ notes: 'Paperback' });
    expect(updated.body.item.notes).toBe('Paperback');

    expect((await auth('delete', `/api/items/${id}`)).status).toBe(204);
    expect((await auth('get', `/api/items/${id}`)).status).toBe(404);
  });

  it('validates input', async () => {
    const { auth } = await signUp();
    expect((await auth('post', '/api/items').send({ name: '' })).status).toBe(400);
    expect((await auth('post', '/api/items').send({ name: 'Thing', category: 'spaceship' })).status).toBe(400);
    expect((await auth('patch', '/api/items/not-an-id').send({ name: 'x' })).status).toBe(400);
  });

  it('rejects duplicate names for the same owner, ignoring case', async () => {
    const { auth } = await signUp();
    await auth('post', '/api/items').send({ name: 'Catan' });
    const dup = await auth('post', '/api/items').send({ name: 'catan' });
    expect(dup.status).toBe(409);
  });

  it('filters by search text, category and lent status', async () => {
    const { auth } = await signUp();
    const dune = (await auth('post', '/api/items').send({ name: 'Dune', category: 'book' })).body.item;
    await auth('post', '/api/items').send({ name: 'Drill', category: 'tool' });
    await auth('post', '/api/items').send({ name: 'Sapiens', category: 'book' });
    await auth('post', '/api/loans').send({ itemId: dune._id, newPersonName: 'Riya', dueAt: day(7) });

    const names = async (query) => (await auth('get', `/api/items${query}`)).body.items.map((i) => i.name);
    expect(await names('?q=dr')).toEqual(['Drill']);
    expect(await names('?category=book')).toEqual(['Dune', 'Sapiens']);
    expect(await names('?status=lent')).toEqual(['Dune']);
    expect(await names('?status=available')).toEqual(['Drill', 'Sapiens']);
    // Regex characters in the search are treated as plain text.
    expect(await names('?q=.*')).toEqual([]);
  });

  it('refuses to delete an item that is lent out, and removes history otherwise', async () => {
    const { auth } = await signUp();
    const item = (await auth('post', '/api/items').send({ name: 'Ladder' })).body.item;
    const loan = (await auth('post', '/api/loans').send({ itemId: item._id, newPersonName: 'Dev', dueAt: day(3) })).body.loan;

    const blocked = await auth('delete', `/api/items/${item._id}`);
    expect(blocked.status).toBe(409);

    await auth('patch', `/api/loans/${loan._id}/return`).send({});
    expect((await auth('delete', `/api/items/${item._id}`)).status).toBe(204);
    expect(await Loan.countDocuments({ item: item._id })).toBe(0);
  });

  it('keeps users’ data separate', async () => {
    const alice = await signUp();
    const bob = await signUp();
    const item = (await alice.auth('post', '/api/items').send({ name: 'Private thing' })).body.item;

    expect((await bob.auth('get', '/api/items')).body.items).toHaveLength(0);
    expect((await bob.auth('get', `/api/items/${item._id}`)).status).toBe(404);
    expect((await bob.auth('delete', `/api/items/${item._id}`)).status).toBe(404);
    // Bob can use the same name, uniqueness is per owner.
    expect((await bob.auth('post', '/api/items').send({ name: 'Private thing' })).status).toBe(201);
  });
});
