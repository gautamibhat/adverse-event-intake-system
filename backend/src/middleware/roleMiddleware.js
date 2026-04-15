import { AppError } from '../utils/appError.js';

export function requireRole(allowedRoles = []) {
  return (req, _res, next) => {
    // TODO: Replace with JWT auth and persisted users.
    const role = req.header('x-user-role') || 'consumer';
    if (!allowedRoles.includes(role)) {
      return next(new AppError(`Role '${role}' is not allowed for this action`, 403));
    }
    req.user = { role, id: 'placeholder-user-id' };
    next();
  };
}
