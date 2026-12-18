import { z } from 'zod';
import mongoose from 'mongoose';

export const objectId = (label = 'id') =>
  z.string().refine((value) => mongoose.isValidObjectId(value), { message: `Invalid ${label}` });

/** A calendar date sent as "YYYY-MM-DD". Turned into a Date (UTC midnight). */
export const calendarDate = (label) =>
  z
    .string({ required_error: `${label} is required` })
    .regex(/^\d{4}-\d{2}-\d{2}$/, `${label} must be a date like 2026-01-31`)
    .transform((value) => new Date(`${value}T00:00:00.000Z`))
    .refine((date) => !Number.isNaN(date.getTime()), `${label} is not a real date`);

export const idParams = z.object({ id: objectId() });

/** Optional trimmed text that accepts "" (used to clear a field). */
export const optionalText = (max) => z.string().trim().max(max).optional();
