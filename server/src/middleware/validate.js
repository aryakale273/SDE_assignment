import { AppError } from '../utils/AppError.js';

/**
 * Validates part of the request against a Zod schema. On success the parsed (trimmed,
 * typed, defaulted) values are stored on req.valid so controllers never touch raw input.
 *
 *   router.post('/', validate(createItemSchema), createItem)
 *   router.get('/', validate(listItemsQuery, 'query'), listItems)
 */
export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source] ?? {});
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || source,
        message: issue.message,
      }));
      return next(AppError.badRequest(details[0].message, details));
    }
    req.valid = { ...req.valid, [source]: result.data };
    return next();
  };
}
