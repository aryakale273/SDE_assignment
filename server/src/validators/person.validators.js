import { z } from 'zod';
import { optionalText } from './common.js';

export const createPersonSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(60),
  contact: optionalText(120),
  notes: optionalText(500),
});

export const updatePersonSchema = createPersonSchema
  .partial()
  .refine((body) => Object.keys(body).length > 0, 'Send at least one field to update');
