import { z } from 'zod';
import { ITEM_CATEGORIES } from '../models/Item.js';
import { optionalText } from './common.js';

export const createItemSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(80),
  category: z.enum(ITEM_CATEGORIES).default('other'),
  notes: optionalText(500),
});

export const updateItemSchema = createItemSchema
  .partial()
  .refine((body) => Object.keys(body).length > 0, 'Send at least one field to update');

export const listItemsQuery = z.object({
  q: z.string().trim().max(80).optional(),
  category: z.enum(ITEM_CATEGORIES).optional(),
  status: z.enum(['available', 'lent']).optional(),
});
