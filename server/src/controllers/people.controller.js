import { Loan } from '../models/Loan.js';
import { Person } from '../models/Person.js';
import { getPeopleWithStats } from '../services/person.service.js';
import { AppError } from '../utils/AppError.js';

export async function listPeople(req, res) {
  res.json({ people: await getPeopleWithStats(req.user._id) });
}

export async function getPerson(req, res) {
  const [person] = await getPeopleWithStats(req.user._id, req.params.id);
  if (!person) throw AppError.notFound('Person');

  const loans = await Loan.find({ person: person._id }).sort({ lentAt: -1, createdAt: -1 }).populate('item', 'name category');
  res.json({ person, loans });
}

export async function createPerson(req, res) {
  const person = await Person.create({ ...req.valid.body, owner: req.user._id });
  res.status(201).json({ person });
}

export async function updatePerson(req, res) {
  const person = await Person.findOneAndUpdate({ _id: req.params.id, owner: req.user._id }, req.valid.body, {
    new: true,
    runValidators: true,
  });
  if (!person) throw AppError.notFound('Person');
  res.json({ person });
}

export async function deletePerson(req, res) {
  const person = await Person.findOne({ _id: req.params.id, owner: req.user._id });
  if (!person) throw AppError.notFound('Person');
  if (await Loan.exists({ person: person._id, status: 'active' })) {
    throw AppError.conflict(`${person.name} still has your things. Mark them returned first.`);
  }
  await Promise.all([Loan.deleteMany({ person: person._id }), person.deleteOne()]);
  res.status(204).end();
}
