import fs from 'fs/promises';
import mongoose from 'mongoose';
import path from 'path';
import { env } from '../config/env.js';
import { Case } from '../models/Case.js';
import { FollowUpRequest } from '../models/FollowUpRequest.js';
import { AuditLog } from '../models/AuditLog.js';
import { AppError } from '../utils/appError.js';
import { CASE_READINESS_STATUS, CASE_STATUS_MAP, caseFollowUpStatusMap } from '../constants/referenceData.js';
import { writeAuditLog } from './auditService.js';
import { validateCase } from './caseValidationService.js';
import {
  computeCaseReadinessStatus,
  getCaseReadinessFlags,
  getMinimumValidAssessment,
  getMinimumValidChecklist
} from './caseStatusService.js';
import { getEffectiveFormConfig } from './formConfigService.js';

const MAX_PAGE_SIZE = 50;
const REVIEWER_STATUS_FILTERS = [
  CASE_STATUS_MAP.SUBMITTED,
  ...Object.values(CASE_READINESS_STATUS)
];
const REVIEW_OUTCOMES = new Set([
  '',
  'Needs follow-up',
  'Valid case',
  'Insufficient information',
  'Ready for mapping',
  'Duplicate suspected',
  'Not reportable',
  'needs_follow_up',
  'reviewed',
  'accepted',
  'rejected'
]);
const OPEN_FOLLOW_UP_STATUS = caseFollowUpStatusMap.OPEN;

function serializeReviewer(user) {
  if (!user) {
    return null;
  }

  return {
    id: user._id?.toString?.() || user.id,
    name: user.name,
    email: user.email,
    role: user.role
  };
}

function serializeAttachment(attachment) {
  return {
    id: attachment._id?.toString?.() || attachment.id || '',
    fileName: attachment.fileName,
    fileType: attachment.fileType,
    mimeType: attachment.mimeType,
    sizeBytes: attachment.sizeBytes,
    category: attachment.category,
    description: attachment.description,
    uploadedBy: attachment.uploadedBy,
    uploadedAt: attachment.uploadedAt,
    createdAt: attachment.createdAt,
    updatedAt: attachment.updatedAt
  };
}

function getUploadRoot() {
  return path.resolve(process.cwd(), env.uploadDir);
}

function serializeFollowUpRequest(request) {
  return {
    id: request._id.toString(),
    caseId: request.caseId?.toString?.() || request.caseId,
    requestedByRole: request.requestedByRole,
    questions: request.questions || [],
    status: request.status,
    responseText: request.responseText,
    createdAt: request.createdAt,
    updatedAt: request.updatedAt
  };
}

function serializeAuditLog(log) {
  return {
    id: log._id.toString(),
    createdAt: log.createdAt,
    actor: {
      id: log.actorId?.toString() || null,
      name: log.actorName,
      email: log.actorEmail,
      role: log.actorRole
    },
    action: log.action,
    details: log.metadata || {}
  };
}

function getPatientIdentifierSummary(patient = {}) {
  if (patient.patientinitial) {
    return `Initials: ${patient.patientinitial}`;
  }

  if (patient.patientagegroup || patient.patientsex) {
    return [patient.patientagegroup, patient.patientsex].filter(Boolean).join(', ');
  }

  if (patient.patientonsetage || patient.patientonsetageunit) {
    return [patient.patientonsetage, patient.patientonsetageunit].filter(Boolean).join(' ');
  }

  return 'Not provided';
}

function getSuspectProduct(drugs = []) {
  const suspect = Array.isArray(drugs)
    ? drugs.find((drug) => drug?.drugcharacterization === 'Suspect')
    : null;

  return suspect?.medicinalproduct || drugs?.[0]?.medicinalproduct || '';
}

function getReactionSummary(reactions = [], patientdeath = {}) {
  const reactionText = Array.isArray(reactions)
    ? reactions.map((reaction) => reaction?.primarysourcereaction).filter(Boolean).join(', ')
    : '';

  if (reactionText) {
    return reactionText;
  }

  return patientdeath?.patientdeathreport || '';
}

function hasDeathDetail(patientdeath = {}) {
  return Boolean(
    patientdeath?.patientdeathdate ||
    patientdeath?.patientdeathreport ||
    patientdeath?.patientautopsyyesno === true ||
    patientdeath?.patientdetermineautopsy
  );
}

function getPriority(caseDoc, hasOpenFollowUp) {
  const safetyReport = caseDoc.safetyreport || {};

  if (
    safetyReport.seriousnessdeath ||
    safetyReport.seriousnesslifethreatening ||
    hasDeathDetail(caseDoc.patientdeath)
  ) {
    return 'High';
  }

  if (safetyReport.serious || hasOpenFollowUp) {
    return 'Medium';
  }

  return 'Normal';
}

function getCompletenessBadges(flags = {}) {
  const badges = [];

  if (flags.minValid) badges.push('Minimum valid');
  if (flags.reviewReady) badges.push('Review ready');
  if (flags.regMappingReady) badges.push('Consent complete');

  return badges.length ? badges : ['Needs triage'];
}

async function serializeCaseSummary(caseDoc, followUpRequests = [], formConfig = null) {
  const plainCase = typeof caseDoc.toObject === 'function' ? caseDoc.toObject() : caseDoc;
  const config = formConfig ?? await getEffectiveFormConfig({ includeDisabled: true });
  const [flags, minimumValidChecklist, minimumValidAssessment] = await Promise.all([
    getCaseReadinessFlags(plainCase, config),
    getMinimumValidChecklist(plainCase, config),
    getMinimumValidAssessment(plainCase, config)
  ]);
  const openFollowUps = followUpRequests.filter((request) => request.status === OPEN_FOLLOW_UP_STATUS);

  return {
    id: plainCase._id?.toString?.() || plainCase.id,
    uuid: plainCase.uuid,
    casenumber: plainCase.casenumber,
    status: plainCase.caseSubmitted ? CASE_STATUS_MAP.SUBMITTED : plainCase.readinessStatus,
    caseSubmitted: Boolean(plainCase.caseSubmitted),
    readinessStatus: plainCase.readinessStatus,
    assignedReviewer: serializeReviewer(plainCase.assignedReviewer),
    patientIdentifierSummary: getPatientIdentifierSummary(plainCase.patient),
    suspectProduct: getSuspectProduct(plainCase.drugs),
    reactionSummary: getReactionSummary(plainCase.reaction, plainCase.patientdeath),
    completeness: flags,
    minimumValidAssessment,
    completenessBadges: getCompletenessBadges(flags),
    minimumValidChecklist,
    missingMinimumValidElements: minimumValidChecklist
      .filter((item) => !item.complete)
      .map((item) => item.label),
    priority: getPriority(plainCase, openFollowUps.length > 0),
    followUpSummary: {
      open: openFollowUps.length,
      total: followUpRequests.length
    },
    reviewerReview: plainCase.reviewerReview || {},
    submittedAt: plainCase.submittedAt,
    createdAt: plainCase.createdAt,
    updatedAt: plainCase.updatedAt
  };
}

function getReviewerVisibilityQuery() {
  return {
    caseSubmitted: true
  };
}

async function findReviewerCase(caseId) {
  const filters = [{ casenumber: caseId }, { uuid: caseId }];

  if (mongoose.isValidObjectId(caseId)) {
    filters.push({ _id: caseId });
  }

  const caseDoc = await Case.findOne({
    $and: [
      getReviewerVisibilityQuery(),
      { $or: filters }
    ]
  })
    .populate('assignedReviewer', 'name email role active')
    .populate('reviewerReview.reviewedBy', 'name email role active');

  if (!caseDoc) {
    throw new AppError('Case not found', 404);
  }

  return caseDoc;
}

export async function listReviewerCases({
  status = '',
  search = '',
  page = 1,
  limit = 20,
  quickFilter = 'all',
  assignedReviewerId = '',
  assignedToMe = false,
  seriousness = '',
  followUpPending = false,
  actor = null
} = {}) {
  const cleanPage = Math.max(Number(page) || 1, 1);
  const cleanLimit = Math.min(Math.max(Number(limit) || 20, 1), MAX_PAGE_SIZE);
  const query = getReviewerVisibilityQuery();

  if (status && REVIEWER_STATUS_FILTERS.includes(status)) {
    if (status === CASE_STATUS_MAP.SUBMITTED) {
      query.caseSubmitted = true;
    } else {
      query.readinessStatus = status;
    }
  }

  if (quickFilter === 'minimum_valid') {
    query.readinessStatus = CASE_STATUS_MAP.MINIMUM_VALID;
  }

  if (quickFilter === 'ready_for_safety_review') {
    query.readinessStatus = CASE_STATUS_MAP.READY_FOR_SAFETY_REVIEW;
  }

  if (assignedReviewerId) {
    query.assignedReviewer = assignedReviewerId;
  }

  if (assignedToMe && actor?.id) {
    query.assignedReviewer = actor.id;
  }

  if (seriousness === 'serious') {
    query['safetyreport.serious'] = true;
  }

  if (seriousness === 'high') {
    query.$and = [
      ...(query.$and || []),
      {
        $or: [
          { 'safetyreport.seriousnessdeath': true },
          { 'safetyreport.seriousnesslifethreatening': true },
          { 'patientdeath.patientdeathdate': { $ne: null } },
          { 'patientdeath.patientdeathreport': { $nin: ['', null] } }
        ]
      }
    ];
  }

  if (search) {
    const pattern = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$and = [
      ...(query.$and || []),
      {
        $or: [
          { casenumber: pattern },
          { uuid: pattern }
        ]
      }
    ];
  }

  if (quickFilter === 'follow_up_pending' || followUpPending) {
    const caseIds = await FollowUpRequest.distinct('caseId', { status: OPEN_FOLLOW_UP_STATUS });
    query._id = { $in: caseIds };
  }

  if (quickFilter === 'needs_triage') {
    query.$and = [
      ...(query.$and || []),
      {
        $or: [
          { 'reviewerReview.reviewOutcome': '' },
          { 'reviewerReview.reviewOutcome': { $exists: false } }
        ]
      }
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
  const caseIds = cases.map((caseDoc) => caseDoc._id);
  const followUpRequests = caseIds.length
    ? await FollowUpRequest.find({ caseId: { $in: caseIds } })
    : [];
  const followUpsByCaseId = followUpRequests.reduce((groups, request) => {
    const key = request.caseId.toString();
    groups.set(key, [...(groups.get(key) || []), request]);
    return groups;
  }, new Map());

  const formConfig = await getEffectiveFormConfig({ includeDisabled: true });

  return {
    items: await Promise.all(cases.map((caseDoc) =>
      serializeCaseSummary(caseDoc, followUpsByCaseId.get(caseDoc._id.toString()) || [], formConfig)
    )),
    page: cleanPage,
    limit: cleanLimit,
    total,
    totalPages: Math.max(Math.ceil(total / cleanLimit), 1)
  };
}

export async function getReviewerDashboard(actor = null) {
  const baseQuery = getReviewerVisibilityQuery();
  const openFollowUpCaseIds = await FollowUpRequest.distinct('caseId', { status: OPEN_FOLLOW_UP_STATUS });
  const followUpPendingQuery = {
    ...baseQuery,
    _id: { $in: openFollowUpCaseIds }
  };
  const highPriorityQuery = {
    ...baseQuery,
    $and: [
      ...(baseQuery.$and || []),
      {
        $or: [
          { 'safetyreport.seriousnessdeath': true },
          { 'safetyreport.seriousnesslifethreatening': true },
          { 'patientdeath.patientdeathdate': { $ne: null } },
          { 'patientdeath.patientdeathreport': { $nin: ['', null] } }
        ]
      }
    ]
  };
  const [
    totalReviewable,
    submittedCases,
    minimumValidCases,
    readyForSafetyReview,
    readyForRegMapping,
    followUpPending,
    assignedToMe,
    highPriorityCases,
    recentCases
  ] = await Promise.all([
    Case.countDocuments(baseQuery),
    Case.countDocuments(baseQuery),
    Case.countDocuments({ ...baseQuery, readinessStatus: CASE_STATUS_MAP.MINIMUM_VALID }),
    Case.countDocuments({ ...baseQuery, readinessStatus: CASE_STATUS_MAP.READY_FOR_SAFETY_REVIEW }),
    Case.countDocuments({ ...baseQuery, readinessStatus: CASE_STATUS_MAP.READY_FOR_REG_MAPPING }),
    Case.countDocuments(followUpPendingQuery),
    actor?.id ? Case.countDocuments({ ...baseQuery, assignedReviewer: actor.id }) : Promise.resolve(0),
    Case.countDocuments(highPriorityQuery),
    Case.find(baseQuery)
      .populate('assignedReviewer', 'name email role active')
      .sort({ updatedAt: -1 })
      .limit(6)
  ]);

  return {
    counts: {
      totalReviewable,
      submittedCases,
      minimumValidCases,
      readyForSafetyReview,
      readyForRegMapping,
      followUpPending,
      assignedToMe,
      highPriorityCases
    },
    recentCases: await Promise.all(recentCases.map((caseDoc) => serializeCaseSummary(caseDoc)))
  };
}

export async function getReviewerCaseDetails(caseId) {
  const caseDoc = await findReviewerCase(caseId);
  const [validation, followUpRequests, auditLogs] = await Promise.all([
    validateCase(caseDoc),
    FollowUpRequest.find({ caseId: caseDoc._id }).sort({ createdAt: -1 }),
    AuditLog.find({ caseId: caseDoc._id }).sort({ createdAt: -1 }).limit(100)
  ]);

  const plainCase = caseDoc.toObject();
  const formConfig = await getEffectiveFormConfig({ includeDisabled: true });

  return {
    ...await serializeCaseSummary(plainCase, followUpRequests, formConfig),
    safetyreport: plainCase.safetyreport,
    primarysource: plainCase.primarysource,
    patient: plainCase.patient,
    patientmedicalhistory: plainCase.patientmedicalhistory,
    patientpastdrugtherapy: plainCase.patientpastdrugtherapy,
    patientdeath: plainCase.patientdeath,
    parent: plainCase.parent,
    reaction: plainCase.reaction,
    drugs: plainCase.drugs,
    test: plainCase.test,
    summary: plainCase.summary,
    attachments: (plainCase.attachments || []).map(serializeAttachment),
    consent: plainCase.consent,
    validation,
    followUpRequests: followUpRequests.map(serializeFollowUpRequest),
    auditTrail: auditLogs.map(serializeAuditLog)
  };
}

export async function listFollowUpRequests({ status = '' } = {}) {
  const visibleCaseIds = await Case.distinct('_id', getReviewerVisibilityQuery());
  const query = {
    caseId: { $in: visibleCaseIds }
  };

  if (status) {
    query.status = normalizeFollowUpStatus(status);
  }

  const requests = await FollowUpRequest.find(query)
    .populate('caseId', 'casenumber uuid caseSubmitted readinessStatus patient drugs reaction patientdeath submittedAt updatedAt')
    .sort({ updatedAt: -1 })
    .limit(200);

  const formConfig = await getEffectiveFormConfig({ includeDisabled: true });
  const visibleRequests = requests.filter((request) => request.caseId);

  return Promise.all(visibleRequests.map(async (request) => ({
      ...serializeFollowUpRequest(request),
      case: await serializeCaseSummary(request.caseId, [], formConfig)
    })));
}

function normalizeFollowUpStatus(status = '') {
  const normalized = String(status).trim().toLowerCase();
  const match = Object.values(caseFollowUpStatusMap).find(
    (value) => value.toLowerCase() === normalized
  );

  return match || status;
}

export async function createFollowUpRequest(caseId, payload = {}, actor = null) {
  const questions = normalizeQuestions(payload);

  if (!questions.length) {
    throw new AppError('At least one follow-up question is required', 400);
  }

  const caseDoc = await findReviewerCase(caseId);
  const followUpRequest = await FollowUpRequest.create({
    caseId: caseDoc._id,
    requestedByRole: 'reviewer',
    questions
  });

  await writeAuditLog({
    actor,
    action: 'reviewer_follow_up_requested',
    caseId: caseDoc._id,
    entityType: 'follow_up_request',
    entityId: followUpRequest._id.toString(),
    metadata: {
      casenumber: caseDoc.casenumber,
      questionCount: questions.length
    }
  });

  return serializeFollowUpRequest(followUpRequest);
}

export async function updateReviewerReview(caseId, payload = {}, actor = null) {
  const reviewerNotes = normalizeText(payload.reviewerNotes, 4000);
  const reviewOutcome = normalizeText(payload.reviewOutcome, 80);

  if (!reviewerNotes && !reviewOutcome) {
    throw new AppError('Reviewer notes or review outcome is required', 400);
  }

  if (!REVIEW_OUTCOMES.has(reviewOutcome)) {
    throw new AppError('Review outcome is not supported', 400);
  }

  const caseDoc = await findReviewerCase(caseId);
  caseDoc.reviewerReview = {
    reviewerNotes,
    reviewOutcome,
    reviewedBy: actor?.id || null,
    reviewedAt: new Date()
  };
  caseDoc.readinessStatus = await computeCaseReadinessStatus(caseDoc);

  await caseDoc.save();

  await writeAuditLog({
    actor,
    action: 'reviewer_review_updated',
    caseId: caseDoc._id,
    entityType: 'case',
    entityId: caseDoc.casenumber,
    metadata: {
      casenumber: caseDoc.casenumber,
      reviewOutcome
    }
  });

  await caseDoc.populate('reviewerReview.reviewedBy', 'name email role active');

  return {
    reviewerReview: caseDoc.toObject().reviewerReview
  };
}

export async function assignCaseToReviewer(caseId, actor = null) {
  const caseDoc = await findReviewerCase(caseId);

  caseDoc.assignedReviewer = actor?.id || null;
  caseDoc.assignedAt = new Date();
  await caseDoc.save();

  await writeAuditLog({
    actor,
    action: 'reviewer_assigned_case',
    caseId: caseDoc._id,
    entityType: 'case',
    entityId: caseDoc.casenumber,
    metadata: {
      casenumber: caseDoc.casenumber,
      assignedReviewer: actor?.id || ''
    }
  });

  await caseDoc.populate('assignedReviewer', 'name email role active');
  return serializeCaseSummary(caseDoc);
}

export async function unassignReviewerCase(caseId, actor = null) {
  const caseDoc = await findReviewerCase(caseId);
  const previousReviewer = caseDoc.assignedReviewer?.toString?.() || '';

  caseDoc.assignedReviewer = null;
  caseDoc.assignedAt = null;
  await caseDoc.save();

  await writeAuditLog({
    actor,
    action: 'reviewer_unassigned_case',
    caseId: caseDoc._id,
    entityType: 'case',
    entityId: caseDoc.casenumber,
    metadata: {
      casenumber: caseDoc.casenumber,
      previousReviewer
    }
  });

  return serializeCaseSummary(caseDoc);
}

export async function getReadyForMappingCases(options = {}) {
  return listReviewerCases({
    ...options,
    status: CASE_STATUS_MAP.READY_FOR_REG_MAPPING
  });
}

export async function getStructuredCaseExport(caseId) {
  const caseDetail = await getReviewerCaseDetails(caseId);

  return {
    exportType: 'structured_case_json',
    generatedAt: new Date(),
    note: 'Prepared for downstream mapping workflow. This is not a regulatory submission.',
    case: caseDetail
  };
}

export async function getReviewerAttachmentDownload(caseId, attachmentId) {
  const caseDoc = await findReviewerCase(caseId);
  const attachment = caseDoc.attachments.id(attachmentId);

  if (!attachment) {
    throw new AppError('Attachment not found', 404);
  }

  const uploadRoot = getUploadRoot();
  const storageKey = path.basename(attachment.storageKey || '');

  if (!storageKey) {
    throw new AppError('Attachment file is not available', 404);
  }

  const filePath = path.resolve(uploadRoot, storageKey);
  const relativePath = path.relative(uploadRoot, filePath);

  if (relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
    throw new AppError('Attachment file is not available', 404);
  }

  await fs.access(filePath);

  return {
    filePath,
    fileName: attachment.fileName || storageKey,
    mimeType: attachment.mimeType || 'application/octet-stream'
  };
}

export async function getReviewReports() {
  const weekStart = new Date();
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());

  const baseQuery = getReviewerVisibilityQuery();
  const [
    casesSubmittedThisWeek,
    casesReviewedThisWeek,
    followUpsCreatedThisWeek,
    readyForMapping,
    incompleteCount,
    minimumValidCount
  ] = await Promise.all([
    Case.countDocuments({ ...baseQuery, submittedAt: { $gte: weekStart } }),
    AuditLog.countDocuments({ action: 'reviewer_review_updated', createdAt: { $gte: weekStart } }),
    FollowUpRequest.countDocuments({ createdAt: { $gte: weekStart } }),
    Case.countDocuments({ ...baseQuery, readinessStatus: CASE_STATUS_MAP.READY_FOR_REG_MAPPING }),
    Case.countDocuments({
      caseSubmitted: false,
      readinessStatus: CASE_READINESS_STATUS.INCOMPLETE
    }),
    Case.countDocuments({ ...baseQuery, readinessStatus: CASE_STATUS_MAP.MINIMUM_VALID })
  ]);

  return {
    weekStart,
    casesSubmittedThisWeek,
    casesReviewedThisWeek,
    followUpsCreatedThisWeek,
    readyForMapping,
    incompleteCount,
    minimumValidCount
  };
}

function normalizeQuestions(payload = {}) {
  const rawQuestions = Array.isArray(payload.questions)
    ? payload.questions
    : [payload.questionText || payload.text || ''];

  return rawQuestions
    .map((question) => normalizeText(question, 1000))
    .filter(Boolean);
}

function normalizeText(value, maxLength) {
  return String(value ?? '').trim().slice(0, maxLength);
}
