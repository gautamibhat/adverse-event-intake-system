import { AppError } from '../utils/appError.js';

export function validateBody(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Validation failed', 400, parsed.error.flatten()));
    }

    req.body = parsed.data;
    next();
  };
}
