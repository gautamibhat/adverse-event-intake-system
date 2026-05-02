import { AppError } from '../utils/appError.js';
import { verifyAccessToken } from '../services/authService.js';

function getBearerToken(req) {
  const header = req.header('authorization') || '';

  if (!header.toLowerCase().startsWith('bearer ')) {
    return '';
  }

  return header.slice(7).trim();
}

export function authenticateUser(req, _res, next) {
  Promise.resolve().then(async () => {
    const token = getBearerToken(req);

    if (!token) {
      throw new AppError('Authentication required', 401);
    }

    req.user = await verifyAccessToken(token);
    next();
  }).catch(next);
}

export function authorizeRoles(allowedRoles = []) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('Forbidden', 403));
    }

    next();
  };
}

export function authorizePermissions(requiredPermissions = []) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }

    const permissions = new Set(req.user.permissions ?? []);
    const hasRequiredPermissions = requiredPermissions.every((permission) =>
      permissions.has(permission)
    );

    if (!hasRequiredPermissions) {
      return next(new AppError('Forbidden', 403));
    }

    next();
  };
}

export function requirePasswordChangeComplete(req, _res, next) {
  if (!req.user) {
    return next(new AppError('Authentication required', 401));
  }

  if (req.user.mustChangePassword) {
    return next(new AppError('Password change required', 403, {
      code: 'PASSWORD_CHANGE_REQUIRED'
    }));
  }

  next();
}
