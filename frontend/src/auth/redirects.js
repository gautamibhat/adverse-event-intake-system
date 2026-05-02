const PERMISSIONS = {
  ADMIN_ACCESS: 'admin:access',
  CASE_REVIEW: 'case:review',
  CASE_REPORT: 'case:report'
};

export function getDefaultPathForUser(user) {
  if (user?.mustChangePassword) {
    return '/change-password';
  }

  const permissions = new Set(user?.permissions ?? []);

  if (user?.role === 'admin' || permissions.has(PERMISSIONS.ADMIN_ACCESS)) {
    return '/admin';
  }

  if (user?.role === 'reviewer' || permissions.has(PERMISSIONS.CASE_REVIEW)) {
    return '/reviewer';
  }

  if (user?.role === 'consumer' || permissions.has(PERMISSIONS.CASE_REPORT)) {
    return '/consumer';
  }

  return '/consumer';
}
