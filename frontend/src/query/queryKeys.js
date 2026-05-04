export const queryKeys = {
  admin: {
    all: ['admin'],
    dashboard: () => ['admin', 'dashboard'],
    users: () => ['admin', 'users'],
    reviewers: () => ['admin', 'reviewers'],
    cases: (filters) => ['admin', 'cases', filters],
    casesRoot: () => ['admin', 'cases'],
    case: (caseNumber) => ['admin', 'case', caseNumber],
    auditLogs: () => ['admin', 'auditLogs'],
    formConfig: () => ['admin', 'formConfig'],
    settings: () => ['admin', 'settings']
  },
  case: {
    formConfig: () => ['case', 'formConfig']
  },
  reviewer: {
    all: ['reviewer'],
    dashboard: () => ['reviewer', 'dashboard'],
    cases: (assignedOnly, filters) => ['reviewer', 'cases', assignedOnly, filters],
    casesRoot: () => ['reviewer', 'cases'],
    case: (id) => ['reviewer', 'case', id],
    followUps: (status) => ['reviewer', 'followUps', status],
    followUpsRoot: () => ['reviewer', 'followUps'],
    readyForMapping: (page) => ['reviewer', 'readyForMapping', page],
    readyForMappingRoot: () => ['reviewer', 'readyForMapping'],
    reports: () => ['reviewer', 'reports'],
    caseExport: (caseNumber) => ['reviewer', 'caseExport', caseNumber]
  }
};
