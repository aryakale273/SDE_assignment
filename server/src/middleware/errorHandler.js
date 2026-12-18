import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export function notFound(req, _res, next) {
  next(new AppError(404, `Route ${req.method} ${req.originalUrl} does not exist.`, 'ROUTE_NOT_FOUND'));
}

/** Maps known error types to an AppError so the response shape is always the same. */
function normalize(err) {
  if (err instanceof AppError) return err;

  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return AppError.badRequest(details[0]?.message ?? 'Invalid data', details);
  }
  if (err instanceof mongoose.Error.CastError) {
    return AppError.badRequest(`Invalid value for ${err.path}`);
  }
  // Duplicate key from a unique index.
  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern ?? {}).at(-1) ?? 'value';
    if (err.message?.includes('one_active_loan_per_item')) {
      return AppError.conflict('This item is already lent out.');
    }
    return AppError.conflict(`That ${field} is already in use.`);
  }
  // Malformed JSON body.
  if (err?.type === 'entity.parse.failed') {
    return AppError.badRequest('Request body is not valid JSON.');
  }
  return null;
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  const known = normalize(err);
  if (!known && !env.isTest) console.error(err);

  const error = known ?? new AppError(500, 'Something went wrong on our side.', 'INTERNAL_ERROR');
  res.status(error.status).json({
    error: { code: error.code, message: error.message, ...(error.details && { details: error.details }) },
  });
}
