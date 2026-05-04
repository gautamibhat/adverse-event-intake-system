import { COMMON_LABELS } from './uiLabels.js';

export const REVIEWER_CASE_TABLE_COLUMNS = {
  caseId: COMMON_LABELS.caseId,
  status: COMMON_LABELS.status,
  priority: COMMON_LABELS.priority,
  missingMinimumElements: 'Missing minimum elements',
  completeness: 'Completeness',
  assignedReviewer: COMMON_LABELS.assignedReviewer,
  patient: COMMON_LABELS.patient,
  suspectProduct: COMMON_LABELS.suspectProduct,
  reactionEvent: COMMON_LABELS.reactionEvent,
  updated: COMMON_LABELS.updated,
  open: COMMON_LABELS.open
};

export const REVIEWER_FOLLOW_UP_TABLE_COLUMNS = {
  caseId: COMMON_LABELS.caseId,
  status: COMMON_LABELS.status,
  questions: COMMON_LABELS.questions,
  updated: COMMON_LABELS.updated,
  openCase: COMMON_LABELS.openCase
};

export const ADMIN_CASE_TABLE_COLUMNS = {
  caseId: COMMON_LABELS.caseId,
  status: COMMON_LABELS.status,
  reviewer: 'Reviewer',
  updated: COMMON_LABELS.updated,
  assign: 'Assign',
  details: COMMON_LABELS.details
};

export const ADMIN_USER_TABLE_COLUMNS = {
  name: COMMON_LABELS.name,
  email: COMMON_LABELS.email,
  role: COMMON_LABELS.role,
  status: COMMON_LABELS.status,
  password: 'Password',
  created: COMMON_LABELS.created,
  actions: COMMON_LABELS.actions
};

export const AUDIT_LOG_TABLE_COLUMNS = {
  date: COMMON_LABELS.date,
  dateTime: COMMON_LABELS.dateTime,
  actor: COMMON_LABELS.actor,
  role: COMMON_LABELS.role,
  action: COMMON_LABELS.action,
  entity: COMMON_LABELS.entity,
  details: COMMON_LABELS.details
};

export const ATTACHMENT_TABLE_COLUMNS = {
  file: COMMON_LABELS.file,
  type: COMMON_LABELS.type,
  size: 'Size',
  category: COMMON_LABELS.category,
  status: COMMON_LABELS.status,
  remove: COMMON_LABELS.remove
};

export const FORM_CONFIG_TABLE_COLUMNS = {
  section: 'Section',
  repeatable: 'Repeatable',
  field: 'Field',
  type: COMMON_LABELS.type,
  path: 'Path',
  required: 'Required',
  enabled: 'Enabled'
};
