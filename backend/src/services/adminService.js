import { ROLES } from '../constants/auth.js';
import { CASE_STATUS_MAP } from '../constants/referenceData.js';
import { Case } from '../models/Case.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/appError.js';
import { escapeRegExp, getPagination } from '../utils/queryUtils.js';
import { writeAuditLog, listAuditLogs } from './auditService.js';
import { getSystemSettings, updateSystemSettings } from './systemSettingsService.js';
import { getEffectiveFormConfig, updateFieldOverride } from './formConfigService.js';
import { toAdminCaseDetailDto, toCaseListDto } from '../serializers/caseSerializer.js';

export async function getDashboardStats() {
  const [
    totalUsers,
    activeUsers,
    totalCases,
    draftCases,
    submittedCases,
    underReviewCases,
    recentActivity
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ active: true }),
    Case.countDocuments({}),
    Case.countDocuments({ caseSubmitted: false }),
    Case.countDocuments({ caseSubmitted: true }),
    Case.countDocuments({ assignedReviewer: { $ne: null } }),
    listAuditLogs({ limit: 10, sort: '-createdAt' })
  ]);

  return {
    users: {
      total: totalUsers,
      active: activeUsers,
      inactive: Math.max(totalUsers - activeUsers, 0)
    },
    cases: {
      total: totalCases,
      draft: draftCases,
      submitted: submittedCases,
      underReview: underReviewCases,
      closed: 0
    },
    recentActivity
  };
}

const MAX_CASE_PAGE_SIZE = 50;

export async function listCases({
  assignment = '',
  status = '',
  reviewerId = '',
  search = '',
  page = 1,
  limit = 10
} = {}) {
  const { cleanPage, cleanLimit } = getPagination({
    page,
    limit,
    defaultLimit: 10,
    maxLimit: MAX_CASE_PAGE_SIZE
  });
  const query = {};

  if (status) {
    if (status === CASE_STATUS_MAP.SUBMITTED) {
      query.caseSubmitted = true;
    } else {
      query.readinessStatus = status;
    }
  }

  if (assignment === 'assigned') {
    query.assignedReviewer = { $exists: true, $ne: null };
  }

  if (assignment === 'unassigned') {
    query.assignedReviewer = null;
  }

  if (reviewerId) {
    query.assignedReviewer = reviewerId;
  }

  if (search) {
    const pattern = new RegExp(escapeRegExp(search), 'i');
    const matchingReviewerIds = await User.find({
      $or: [
        { name: pattern },
        { email: pattern }
      ]
    }).distinct('_id');

    query.$or = [
      { casenumber: pattern },
      { uuid: pattern },
      { readinessStatus: pattern },
      { assignedReviewer: { $in: matchingReviewerIds } }
    ];
  }

  const [total, cases] = await Promise.all([
    Case.countDocuments(query),
    Case.find(query)
      .populate('assignedReviewer', 'name email role active')
      .sort({ updatedAt: -1 })
      .skip((cleanPage - 1) * cleanLimit)
      .limit(cleanLimit)
  ]);

  return {
    items: await Promise.all(cases.map((caseDoc) =>
      toCaseListDto(caseDoc, { includeReadiness: false })
    )),
    page: cleanPage,
    limit: cleanLimit,
    total,
    totalPages: Math.max(Math.ceil(total / cleanLimit), 1)
  };
}

export async function getCaseDetails(caseNumber) {
  const caseDoc = await Case.findOne({ casenumber: caseNumber })
    .populate('assignedReviewer', 'name email role active');

  if (!caseDoc) {
    throw new AppError('Case not found', 404);
  }

  return toAdminCaseDetailDto(caseDoc);
}

export async function assignCase(caseNumber, reviewerId, actor = null) {
  if (!reviewerId) {
    throw new AppError('Reviewer is required', 400);
  }

  const [caseDoc, reviewer] = await Promise.all([
    Case.findOne({ casenumber: caseNumber }),
    User.findById(reviewerId)
  ]);

  if (!caseDoc) {
    throw new AppError('Case not found', 404);
  }

  if (!reviewer || !reviewer.active || reviewer.role !== ROLES.REVIEWER) {
    throw new AppError('Active reviewer not found', 400);
  }

  const previousReviewer = caseDoc.assignedReviewer?.toString() || '';
  caseDoc.assignedReviewer = reviewer._id;
  caseDoc.assignedAt = new Date();

  await caseDoc.save();

  await writeAuditLog({
    actor,
    action: previousReviewer ? 'admin_reassigned_case' : 'admin_assigned_case',
    caseId: caseDoc._id,
    entityType: 'case',
    entityId: caseDoc.casenumber,
    metadata: {
      casenumber: caseDoc.casenumber,
      previousReviewer,
      assignedReviewer: {
        id: reviewer._id.toString(),
        name: reviewer.name,
        email: reviewer.email
      }
    }
  });

  await caseDoc.populate('assignedReviewer', 'name email role active');
  return toAdminCaseDetailDto(caseDoc);
}

export async function listReviewers() {
  const reviewers = await User.find({ role: ROLES.REVIEWER, active: true }).sort({ name: 1 });
  return reviewers.map((reviewer) => reviewer.toAuthJSON());
}

export async function getFormConfigurationSummary() {
  const config = await getEffectiveFormConfig({ includeDisabled: true });

  return {
    formId: config.formId,
    version: config.version,
    sections: config.sections.map((section) => ({
      id: section.id,
      label: section.label,
      modelPath: section.modelPath,
      repeatable: Boolean(section.repeatable),
      fields: section.fields.map((field) => ({
        name: field.name,
        label: field.label,
        path: field.path,
        type: field.component,
        dataType: field.dataType,
        required: Boolean(field.required),
        enabled: field.enabled !== false
      }))
    }))
  };
}

export async function updateFormFieldConfiguration(payload = {}, actor = null) {
  await updateFieldOverride({
    sectionId: payload.sectionId,
    fieldPath: payload.fieldPath,
    required: payload.required,
    enabled: payload.enabled
  }, actor);

  return getFormConfigurationSummary();
}

export async function getAdminSettings() {
  return getSystemSettings();
}

export async function updateAdminSettings(payload = {}, actor = null) {
  const before = await getSystemSettings();
  const updated = await updateSystemSettings(payload);

  await writeAuditLog({
    actor,
    action: 'SETTINGS_UPDATED',
    entityType: 'settings',
    entityId: 'system',
    metadata: {
      changedSections: Object.keys(payload).filter((section) =>
        ['session', 'passwordPolicy', 'draft'].includes(section)
      ),
      before,
      after: updated
    }
  });

  return updated;
}

export { listAuditLogs };
