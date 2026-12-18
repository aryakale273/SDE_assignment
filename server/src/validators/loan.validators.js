import { z } from 'zod';
import { RETURN_CONDITIONS } from '../models/Loan.js';
import { calendarDate, objectId, optionalText } from './common.js';

export const createLoanSchema = z
  .object({
    itemId: objectId('item'),
    // Either an existing person, or a name to create a new person on the fly.
    personId: objectId('person').optional(),
    newPersonName: z.string().trim().min(1).max(60).optional(),
    lentAt: calendarDate('Lent date').optional(),
    dueAt: calendarDate('Due date'),
    note: optionalText(300),
  })
  .refine((body) => Boolean(body.personId) !== Boolean(body.newPersonName), {
    message: 'Choose a person or enter a new name (not both)',
    path: ['personId'],
  });

export const returnLoanSchema = z.object({
  condition: z.enum(RETURN_CONDITIONS).default('good'),
  returnNote: optionalText(300),
});

export const extendLoanSchema = z.object({
  dueAt: calendarDate('New due date'),
});

export const listLoansQuery = z.object({
  status: z.enum(['active', 'returned', 'overdue']).optional(),
  personId: objectId('person').optional(),
  itemId: objectId('item').optional(),
});
