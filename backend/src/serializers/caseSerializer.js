import { CASE_READINESS_STATUS, CASE_STATUS_MAP, caseFollowUpStatusMap } from '../constants/referenceData.js';
import { CASE_RESPONSE_PROFILES } from '../constants/caseResponseProfiles.js';
import {
  getCaseReadinessFlags,
  getMinimumValidAssessment,
  getMinimumValidChecklist
} from '../services/caseStatusService.js';

const OPEN_FOLLOW_UP_STATUS = caseFollowUpStatusMap.OPEN;

function toPlainCase(caseDoc = {}) {
  return typeof caseDoc.toObject === 'function' ? caseDoc.toObject() : caseDoc;
}

function pickFields(source = {}, fields = []) {
  return fields.reduce((result, field) => {
    if (source?.[field] !== undefined) {
      result[field] = source[field];
    }

    return result;
  }, {});
}

function pickArrayFields(items = [], fields = []) {
  return Array.isArray(items)
    ? items.map((item) => pickFields(item, fields))
    : [];
}

export function serializeReviewer(user) {
  if (!user) {
    return null;
  }

  return {
    id: user._id?.toString?.() || user.id,
    name: user.name,
    role: user.role,
    active: user.active
  };
}

export function serializeAttachment(attachment) {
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

export function serializeFollowUpRequest(request) {
  return {
    id: request._id?.toString?.() || request.id,
    caseId: request.caseId?.toString?.() || request.caseId,
    requestedByRole: request.requestedByRole,
    questions: request.questions || [],
    status: request.status,
    responseText: request.responseText,
    createdAt: request.createdAt,
    updatedAt: request.updatedAt
  };
}

export function serializeAuditLog(log) {
  return {
    id: log._id?.toString?.() || log.id,
    createdAt: log.createdAt,
    actor: {
      id: log.actorId?.toString?.() || null,
      name: log.actorName,
      role: log.actorRole
    },
    action: log.action
  };
}

function getStatus(plainCase = {}) {
  return plainCase.caseSubmitted
    ? CASE_STATUS_MAP.SUBMITTED
    : plainCase.readinessStatus || CASE_READINESS_STATUS.INCOMPLETE;
}

function hasAnyPatientValue(patient = {}) {
  return Object.values(patient || {}).some((value) => {
    if (Array.isArray(value)) {
      return value.length > 0;
    }

    return value !== undefined && value !== null && value !== '';
  });
}

function getPatientListSummary(patient = {}) {
  return hasAnyPatientValue(patient) ? 'Provided' : 'Not provided';
}

function getPatientDetailSummary(patient = {}) {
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

export function getSuspectProduct(drugs = []) {
  const suspect = Array.isArray(drugs)
    ? drugs.find((drug) => drug?.drugcharacterization === 'Suspect')
    : null;

  return suspect?.medicinalproduct || drugs?.[0]?.medicinalproduct || '';
}

export function getReactionSummary(reactions = [], patientdeath = {}, { includeDeathNarrative = false } = {}) {
  const reactionText = Array.isArray(reactions)
    ? reactions.map((reaction) => reaction?.primarysourcereaction).filter(Boolean).join(', ')
    : '';

  if (reactionText) {
    return reactionText;
  }

  if (!patientdeath?.patientdeathreport) {
    return '';
  }

  return includeDeathNarrative ? patientdeath.patientdeathreport : 'Death detail provided';
}

function hasDeathDetail(patientdeath = {}) {
  return Boolean(
    patientdeath?.patientdeathdate ||
    patientdeath?.patientdeathreport ||
    patientdeath?.patientautopsyyesno === true ||
    patientdeath?.patientdetermineautopsy
  );
}

export function getPriority(caseDoc = {}, hasOpenFollowUp = false) {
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

export async function toCaseListDto(caseDoc, {
  followUpRequests = [],
  formConfig = null,
  includeReadiness = true
} = {}) {
  const plainCase = toPlainCase(caseDoc);
  const openFollowUps = followUpRequests.filter((request) => request.status === OPEN_FOLLOW_UP_STATUS);
  const dto = {
    id: plainCase._id?.toString?.() || plainCase.id,
    uuid: plainCase.uuid,
    casenumber: plainCase.casenumber,
    status: getStatus(plainCase),
    caseSubmitted: Boolean(plainCase.caseSubmitted),
    readinessStatus: plainCase.readinessStatus,
    assignedReviewer: serializeReviewer(plainCase.assignedReviewer),
    patientIdentifierSummary: getPatientListSummary(plainCase.patient),
    suspectProduct: getSuspectProduct(plainCase.drugs),
    reactionSummary: getReactionSummary(plainCase.reaction, plainCase.patientdeath),
    priority: getPriority(plainCase, openFollowUps.length > 0),
    followUpSummary: {
      open: openFollowUps.length,
      total: followUpRequests.length
    },
    submittedAt: plainCase.submittedAt,
    createdAt: plainCase.createdAt,
    updatedAt: plainCase.updatedAt
  };

  if (!includeReadiness || !formConfig) {
    return dto;
  }

  const [flags, minimumValidChecklist, minimumValidAssessment] = await Promise.all([
    getCaseReadinessFlags(plainCase, formConfig),
    getMinimumValidChecklist(plainCase, formConfig),
    getMinimumValidAssessment(plainCase, formConfig)
  ]);

  return {
    ...dto,
    completeness: flags,
    minimumValidAssessment,
    completenessBadges: getCompletenessBadges(flags),
    minimumValidChecklist,
    missingMinimumValidElements: minimumValidChecklist
      .filter((item) => !item.complete)
      .map((item) => item.label)
  };
}

function toDetailBase(plainCase = {}, profile) {
  const patient = pickFields(plainCase.patient, profile.patientFields);

  return {
    id: plainCase._id?.toString?.() || plainCase.id,
    uuid: plainCase.uuid,
    casenumber: plainCase.casenumber,
    status: getStatus(plainCase),
    caseSubmitted: Boolean(plainCase.caseSubmitted),
    readinessStatus: plainCase.readinessStatus,
    assignedReviewer: serializeReviewer(plainCase.assignedReviewer),
    assignedAt: plainCase.assignedAt,
    patientIdentifierSummary: profile === CASE_RESPONSE_PROFILES.LIST
      ? getPatientListSummary(plainCase.patient)
      : getPatientDetailSummary(patient),
    suspectProduct: getSuspectProduct(plainCase.drugs),
    reactionSummary: getReactionSummary(plainCase.reaction, plainCase.patientdeath, {
      includeDeathNarrative: profile.includeNarrative
    }),
    submittedAt: plainCase.submittedAt,
    createdAt: plainCase.createdAt,
    updatedAt: plainCase.updatedAt
  };
}

export async function toReviewerCaseDetailDto(caseDoc, {
  validation = null,
  followUpRequests = [],
  auditLogs = [],
  formConfig = null
} = {}) {
  const profile = CASE_RESPONSE_PROFILES.REVIEWER_DETAIL;
  const plainCase = toPlainCase(caseDoc);
  const summary = await toCaseListDto(plainCase, {
    followUpRequests,
    formConfig,
    includeReadiness: Boolean(formConfig)
  });
  const patient = pickFields(plainCase.patient, profile.patientFields);

  return {
    ...summary,
    patientIdentifierSummary: getPatientDetailSummary(patient),
    safetyreport: plainCase.safetyreport,
    primarysource: pickArrayFields(plainCase.primarysource, profile.reporterFields),
    patient,
    patientmedicalhistory: plainCase.patientmedicalhistory,
    patientpastdrugtherapy: plainCase.patientpastdrugtherapy,
    patientdeath: plainCase.patientdeath,
    parent: plainCase.parent,
    reaction: plainCase.reaction,
    drugs: plainCase.drugs,
    test: plainCase.test,
    summary: profile.includeNarrative ? plainCase.summary : undefined,
    attachments: profile.includeAttachments
      ? (plainCase.attachments || []).map(serializeAttachment)
      : [],
    consent: plainCase.consent,
    validation,
    followUpRequests: followUpRequests.map(serializeFollowUpRequest),
    auditTrail: profile.includeAuditTrail ? auditLogs.map(serializeAuditLog) : []
  };
}

export function toAdminCaseDetailDto(caseDoc) {
  const profile = CASE_RESPONSE_PROFILES.ADMIN_DETAIL;
  const plainCase = toPlainCase(caseDoc);

  return {
    ...toDetailBase(plainCase, profile),
    patient: pickFields(plainCase.patient, profile.patientFields),
    safetyreport: pickFields(plainCase.safetyreport, ['reporttype']),
    reactionCount: Array.isArray(plainCase.reaction) ? plainCase.reaction.length : 0,
    drugCount: Array.isArray(plainCase.drugs) ? plainCase.drugs.length : 0
  };
}

export { CASE_RESPONSE_PROFILES };
