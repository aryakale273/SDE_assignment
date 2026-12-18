import { Item } from '../models/Item.js';
import { Loan } from '../models/Loan.js';
import { AppError } from '../utils/AppError.js';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Lists the user's items, each with its current loan (if any) attached.
 * Two simple queries joined in memory: all items, and all active loans.
 */
export async function listItems(req, res) {
  const { q, category, status } = req.valid.query;
  const filter = { owner: req.user._id };
  if (category) filter.category = category;
  if (q) filter.name = { $regex: escapeRegex(q), $options: 'i' };

  const [items, activeLoans] = await Promise.all([
    Item.find(filter).sort({ name: 1 }).collation({ locale: 'en', strength: 2 }).lean(),
    Loan.find({ owner: req.user._id, status: 'active' }).populate('person', 'name'),
  ]);

  const loanByItem = new Map(activeLoans.map((loan) => [loan.item.toString(), loan.toJSON()]));
  let result = items.map((item) => ({ ...item, activeLoan: loanByItem.get(item._id.toString()) ?? null }));

  if (status === 'available') result = result.filter((item) => !item.activeLoan);
  if (status === 'lent') result = result.filter((item) => item.activeLoan);

  res.json({ items: result });
}

/** One item plus its full lending history (newest first). */
export async function getItem(req, res) {
  const item = await Item.findOne({ _id: req.params.id, owner: req.user._id }).lean();
  if (!item) throw AppError.notFound('Item');

  const loans = await Loan.find({ item: item._id }).sort({ lentAt: -1, createdAt: -1 }).populate('person', 'name');
  res.json({ item: { ...item, activeLoan: loans.find((loan) => loan.status === 'active') ?? null }, loans });
}

export async function createItem(req, res) {
  const item = await Item.create({ ...req.valid.body, owner: req.user._id });
  res.status(201).json({ item });
}

export async function updateItem(req, res) {
  const item = await Item.findOneAndUpdate({ _id: req.params.id, owner: req.user._id }, req.valid.body, {
    new: true,
    runValidators: true,
  });
  if (!item) throw AppError.notFound('Item');
  res.json({ item });
}

/** An item that is out can't be deleted; otherwise its loan history goes with it. */
export async function deleteItem(req, res) {
  const item = await Item.findOne({ _id: req.params.id, owner: req.user._id });
  if (!item) throw AppError.notFound('Item');
  if (await Loan.exists({ item: item._id, status: 'active' })) {
    throw AppError.conflict(`${item.name} is lent out. Mark it returned before deleting it.`);
  }
  await Promise.all([Loan.deleteMany({ item: item._id }), item.deleteOne()]);
  res.status(204).end();
}
