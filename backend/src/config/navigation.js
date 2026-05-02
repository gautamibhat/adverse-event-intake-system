import { PERMISSIONS } from '../constants/auth.js';

const NAV_ITEMS = [
  {
    id: 'consumer-report',
    label: 'Report Event',
    path: '/consumer',
    permission: PERMISSIONS.CASE_REPORT,
    public: true
  },
  {
    id: 'reviewer-workspace',
    label: 'Reviewer',
    path: '/reviewer',
    permission: PERMISSIONS.CASE_REVIEW
  },
  {
    id: 'admin-console',
    label: 'Admin',
    path: '/admin',
    permission: PERMISSIONS.ADMIN_ACCESS
  }
];

export function getNavigationForUser(user = null) {
  const permissions = new Set(user?.permissions ?? [PERMISSIONS.CASE_REPORT]);

  return NAV_ITEMS.filter((item) => {
    if (item.public) {
      return true;
    }

    return item.permission && permissions.has(item.permission);
  }).map(({ public: _public, ...item }) => item);
}
