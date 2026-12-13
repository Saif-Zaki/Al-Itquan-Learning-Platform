import { z, ZodError } from 'zod';
import AppError from '../utils/AppError.js';

/** Reusable Zod primitives for the route validators. */
export const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id');
export const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be HH:mm (24h)');
export const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD');

/**
 * validate({ params, query, body }) - each value is a Zod schema. Parsed (coerced, stripped) data
 * replaces the original, so controllers only ever see validated input.
 */
export const validate = (schemas) => (req, _res, next) => {
  try {
    for (const part of ['params', 'query', 'body']) {
      if (schemas[part]) req[part] = schemas[part].parse(req[part] ?? {});
    }
    next();
  } catch (err) {
    if (err instanceof ZodError) {
      const details = err.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
      return next(new AppError(details[0] ? `${details[0].field ? `${details[0].field}: ` : ''}${details[0].message}` : 'Validation failed', 400, details));
    }
    return next(err);
  }
};

export default validate;
