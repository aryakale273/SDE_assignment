import mongoose from 'mongoose';
import { Person } from '../models/Person.js';
import { startOfDay } from '../utils/dates.js';

/**
 * Returns people with borrowing stats, computed in MongoDB with an aggregation pipeline:
 *   1. $match   – only this user's people (optionally a single person)
 *   2. $lookup  – join each person with their loans
 *   3. $addFields – count active / overdue / returned / returned-on-time loans
 *   4. $project – drop the raw loans array
 *
 * "On time" means returned on or before the due day. Reliability = on time / returned.
 */
export async function getPeopleWithStats(ownerId, personId) {
  const match = { owner: new mongoose.Types.ObjectId(String(ownerId)) };
  if (personId) match._id = new mongoose.Types.ObjectId(String(personId));
  const today = startOfDay();

  const countWhere = (condition) => ({
    $size: { $filter: { input: '$loans', as: 'loan', cond: condition } },
  });

  const people = await Person.aggregate([
    { $match: match },
    { $lookup: { from: 'loans', localField: '_id', foreignField: 'person', as: 'loans' } },
    {
      $addFields: {
        stats: {
          total: { $size: '$loans' },
          active: countWhere({ $eq: ['$$loan.status', 'active'] }),
          overdue: countWhere({
            $and: [{ $eq: ['$$loan.status', 'active'] }, { $lt: ['$$loan.dueAt', today] }],
          }),
          returned: countWhere({ $eq: ['$$loan.status', 'returned'] }),
          returnedOnTime: countWhere({
            $and: [
              { $eq: ['$$loan.status', 'returned'] },
              // Compare calendar days: returned any time on the due day still counts as on time.
              {
                $lte: [
                  { $dateTrunc: { date: '$$loan.returnedAt', unit: 'day' } },
                  { $dateTrunc: { date: '$$loan.dueAt', unit: 'day' } },
                ],
              },
            ],
          }),
        },
      },
    },
    { $project: { loans: 0, __v: 0 } },
    { $sort: { 'stats.active': -1, name: 1 } },
  ]).collation({ locale: 'en', strength: 2 });

  return people.map((person) => ({
    ...person,
    stats: {
      ...person.stats,
      reliability: person.stats.returned
        ? Math.round((person.stats.returnedOnTime / person.stats.returned) * 100)
        : null,
    },
  }));
}
