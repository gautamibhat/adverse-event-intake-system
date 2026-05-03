import { PERMISSIONS, ROLES } from '../constants/auth.js';

const NAV_ITEMS = [
  {
    id: 'consumer-report',
    label: 'Report Event',
    path: '/consumer',
    permission: PERMISSIONS.CASE_REPORT,
    public: true
  },
  {
    id: 'reviewer-dashboard',
    label: 'Dashboard',
    path: '/reviewer',
    permission: PERMISSIONS.CASE_REVIEW
  },
  {
    id: 'reviewer-cases',
    label: 'Case Queue',
    path: '/reviewer/cases',
    permission: PERMISSIONS.CASE_REVIEW
  },
  {
    id: 'reviewer-assigned',
    label: 'My Assigned Cases',
    path: '/reviewer/assigned',
    permission: PERMISSIONS.CASE_REVIEW
  },
  {
    id: 'reviewer-follow-ups',
    label: 'Follow-Up Requests',
    path: '/reviewer/follow-ups',
    permission: PERMISSIONS.CASE_REVIEW
  },
  {
    id: 'reviewer-ready-mapping',
    label: 'Ready for Mapping',
    path: '/reviewer/ready-for-mapping',
    permission: PERMISSIONS.CASE_REVIEW
  },
  {
    id: 'reviewer-reports',
    label: 'Review Reports',
    path: '/reviewer/reports',
    permission: PERMISSIONS.CASE_REVIEW
  },
  {
    id: 'admin-console',
    label: 'Dashboard',
    path: '/admin',
    permission: PERMISSIONS.ADMIN_ACCESS
  },
  {
    id: 'admin-users',
    label: 'User Management',
    path: '/admin/users',
    permission: PERMISSIONS.ADMIN_ACCESS
  },
  {
    id: 'admin-cases',
    label: 'Case Management',
    path: '/admin/cases',
    permission: PERMISSIONS.ADMIN_ACCESS
  },
  {
    id: 'admin-form-config',
    label: 'Form Configuration',
    path: '/admin/form-config',
    permission: PERMISSIONS.ADMIN_ACCESS
  },
  {
    id: 'admin-audit-logs',
    label: 'Audit Logs',
    path: '/admin/audit-logs',
    permission: PERMISSIONS.ADMIN_ACCESS
  },
  {
    id: 'admin-settings',
    label: 'Settings',
    path: '/admin/settings',
    permission: PERMISSIONS.ADMIN_ACCESS
  }
];

export function getNavigationForUser(user = null) {
  if (!user) {
    return NAV_ITEMS.filter((item) => item.public)
      .map(({ public: _public, ...item }) => item);
  }

  const permissions = new Set(user?.permissions ?? [PERMISSIONS.CASE_REPORT]);

  if (user?.role === ROLES.ADMIN) {
    return NAV_ITEMS.filter((item) => item.permission === PERMISSIONS.ADMIN_ACCESS)
      .map(({ public: _public, ...item }) => item);
  }

  if (user?.role === ROLES.REVIEWER) {
    return NAV_ITEMS.filter((item) => item.permission === PERMISSIONS.CASE_REVIEW)
      .map(({ public: _public, ...item }) => item);
  }

  return NAV_ITEMS.filter((item) => {
    if (item.public) {
      return true;
    }

    return item.permission && permissions.has(item.permission);
  }).map(({ public: _public, ...item }) => item);
}
