import { AppError } from '../utils/appError.js';

export function requireRole(allowedRoles = []) {
  return (req, _res, next) => {
    const role = req.user?.role || 'consumer';
    if (!allowedRoles.includes(role)) {
      return next(new AppError(`Role '${role}' is not allowed for this action`, 403));
    }
    req.user = req.user || { role, id: 'guest-consumer' };
    next();
  };
}
