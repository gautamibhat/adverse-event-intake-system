import mongoose from 'mongoose';
import { Case } from '../models/Case.js';
import { FollowUpRequest } from '../models/FollowUpRequest.js';
import { AuditLog } from '../models/AuditLog.js';
import { AppError } from '../utils/appError.js';
import { CASE_STATUS_MAP } from '../constants/referenceData.js';
import { writeAuditLog } from './auditService.js';
import { validateCase } from './caseValidationService.js';
import { evaluateCaseFlags, getMinimumValidChecklist } from './caseStatusService.js';

const MAX_PAGE_SIZE = 50;
const REVIEWER_VISIBLE_STATUSES = [
  CASE_STATUS_MAP.SUBMITTED,
  CASE_STATUS_MAP.MINIMUM_VALID,
  CASE_STATUS_MAP.READY_FOR_SAFETY_REVIEW,
  CASE_STATUS_MAP.READY_FOR_REG_MAPPING
];
const REVIEW_OUTCOMES = new Set([
  '',
  'needs_follow_up',
  'reviewed',
  'accepted',
  'rejected'
]);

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
    mimeType: attachment.mimeType,
    sizeBytes: attachment.sizeBytes,
    category: attachment.category,
    createdAt: attachment.createdAt,
    updatedAt: attachment.updatedAt
  };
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

function serializeCaseSummary(caseDoc, followUpRequests = []) {
  const plainCase = typeof caseDoc.toObject === 'function' ? caseDoc.toObject() : caseDoc;
  const flags = evaluateCaseFlags(plainCase);
  const minimumValidChecklist = getMinimumValidChecklist(plainCase);
  const openFollowUps = followUpRequests.filter((request) => request.status === 'open');

  return {
    id: plainCase._id?.toString?.() || plainCase.id,
    uuid: plainCase.uuid,
    casenumber: plainCase.casenumber,
    status: plainCase.status,
    assignedReviewer: serializeReviewer(plainCase.assignedReviewer),
    patientIdentifierSummary: getPatientIdentifierSummary(plainCase.patient),
    suspectProduct: getSuspectProduct(plainCase.drugs),
    reactionSummary: getReactionSummary(plainCase.reaction, plainCase.patientdeath),
    completeness: flags,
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
    createdAt: plainCase.createdAt,
    updatedAt: plainCase.updatedAt
  };
}

function getReviewerVisibilityQuery() {
  return {
    status: { $in: REVIEWER_VISIBLE_STATUSES },
    $or: [
      { status: CASE_STATUS_MAP.SUBMITTED },
      { draftTokenHash: '' },
      { draftTokenHash: { $exists: false } }
    ]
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
  quickFilter = 'all'
} = {}) {
  const cleanPage = Math.max(Number(page) || 1, 1);
  const cleanLimit = Math.min(Math.max(Number(limit) || 20, 1), MAX_PAGE_SIZE);
  const query = getReviewerVisibilityQuery();

  if (status && REVIEWER_VISIBLE_STATUSES.includes(status)) {
    query.status = status;
  }

  if (quickFilter === 'minimum_valid') {
    query.status = CASE_STATUS_MAP.MINIMUM_VALID;
  }

  if (quickFilter === 'ready_for_safety_review') {
    query.status = CASE_STATUS_MAP.READY_FOR_SAFETY_REVIEW;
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

  if (quickFilter === 'follow_up_pending') {
    const caseIds = await FollowUpRequest.distinct('caseId', { status: 'open' });
    query._id = { $in: caseIds };
  }

  if (quickFilter === 'needs_triage') {
    query.status = CASE_STATUS_MAP.SUBMITTED;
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

  return {
    items: cases.map((caseDoc) =>
      serializeCaseSummary(caseDoc, followUpsByCaseId.get(caseDoc._id.toString()) || [])
    ),
    page: cleanPage,
    limit: cleanLimit,
    total,
    totalPages: Math.max(Math.ceil(total / cleanLimit), 1)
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

  return {
    ...serializeCaseSummary(plainCase, followUpRequests),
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
