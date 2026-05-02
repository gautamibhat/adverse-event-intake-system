export const ROLES = Object.freeze({
  CONSUMER: 'consumer',
  REVIEWER: 'reviewer',
  ADMIN: 'admin'
});

export const PERMISSIONS = Object.freeze({
  CASE_REPORT: 'case:report',
  CASE_REVIEW: 'case:review',
  ADMIN_ACCESS: 'admin:access',
  USER_MANAGE: 'user:manage'
});

export const ROLE_PERMISSIONS = Object.freeze({
  [ROLES.CONSUMER]: [PERMISSIONS.CASE_REPORT],
  [ROLES.REVIEWER]: [PERMISSIONS.CASE_REVIEW],
  [ROLES.ADMIN]: [
    PERMISSIONS.CASE_REVIEW,
    PERMISSIONS.ADMIN_ACCESS,
    PERMISSIONS.USER_MANAGE
  ]
});
