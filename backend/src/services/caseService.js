import crypto, { randomUUID } from 'crypto';
import { Case } from '../models/Case.js';
import { AppError } from '../utils/appError.js';
import { writeAuditLog } from './auditService.js';
import { validateCaseForSubmission } from './caseValidationService.js';
import { computeCaseReadinessStatus } from './caseStatusService.js';
import { CASE_READINESS_STATUS, CASE_STATUS_MAP } from '../constants/referenceData.js';
import { getSystemSettings } from './systemSettingsService.js';

const CASE_WRITABLE_SECTIONS = [
  'safetyreport',
  'primarysource',
  'patient',
  'patientmedicalhistory',
  'patientpastdrugtherapy',
  'patientdeath',
  'parent',
  'reaction',
  'drugs',
  'test',
  'summary',
  'consent'
];

const SYSTEM_FIELDS = new Set([
  '_id',
  'id',
  '__v',
  'uuid',
  'casenumber',
  'caseSubmitted',
  'status',
  'readinessStatus',
  'draftTokenHash',
  'draftTokenCreatedAt',
  'submittedAt',
  'createdAt',
  'updatedAt'
]);

const DRAFT_TOKEN_BYTES = 24;

function generateCaseNumber() {
  return `AE-${new Date().getFullYear()}-${randomUUID()
    .slice(0, 8)
    .toUpperCase()}`;
}

function generateDraftToken() {
  return crypto.randomBytes(DRAFT_TOKEN_BYTES).toString('base64url');
}

function hashDraftToken(draftToken = '') {
  return crypto
    .createHash('sha256')
    .update(String(draftToken))
    .digest('hex');
}

function tokenMatches(storedHash = '', draftToken = '') {
  const candidateHash = hashDraftToken(draftToken);

  return (
    storedHash.length === candidateHash.length &&
    crypto.timingSafeEqual(Buffer.from(storedHash), Buffer.from(candidateHash))
  );
}

function isSubmitted(caseDoc) {
  return caseDoc?.caseSubmitted === true;
}

function getPublicStatus(caseDoc) {
  return isSubmitted(caseDoc)
    ? CASE_STATUS_MAP.SUBMITTED
    : caseDoc?.readinessStatus || CASE_READINESS_STATUS.INCOMPLETE;
}

function toSafeCaseResponse(caseDoc) {
  const plainCase = typeof caseDoc.toObject === 'function'
    ? caseDoc.toObject()
    : { ...caseDoc };

  removeInternalFields(plainCase);
  plainCase.status = getPublicStatus(plainCase);

  return plainCase;
}

function removeInternalFields(value) {
  if (!value || typeof value !== 'object') {
    return;
  }

  if (Array.isArray(value)) {
    value.forEach((item) => removeInternalFields(item));
    return;
  }

  delete value._id;
  delete value.__v;
  delete value.uuid;
  delete value.caseId;
  delete value.draftTokenHash;
  delete value.draftTokenCreatedAt;

  Object.values(value).forEach((item) => removeInternalFields(item));
}

export async function getDraftCaseWithToken(caseId = '', draftToken = '') {
  const settings = await getSystemSettings();

  if (!caseId || (settings.draft.tokenRequired && !draftToken)) {
    throw new AppError('Case ID and draft token are required', 400);
  }

  const caseDoc = await Case.findOne({ casenumber: caseId }).select('+draftTokenHash +draftTokenCreatedAt');

  if (!caseDoc) {
    throw new AppError('Draft case not found', 404);
  }

  if (isSubmitted(caseDoc)) {
    throw new AppError('This case has already been submitted and cannot be edited.', 400);
  }

  if (isDraftExpired(caseDoc, settings.draft.expiryDays)) {
    throw new AppError('This draft has expired and can no longer be edited.', 400);
  }

  if (
    settings.draft.tokenRequired &&
    (!caseDoc.draftTokenHash || !tokenMatches(caseDoc.draftTokenHash, draftToken))
  ) {
    throw new AppError('Invalid case ID or draft token', 401);
  }

  return caseDoc;
}

function isDraftExpired(caseDoc, expiryDays) {
  if (!expiryDays || !caseDoc?.draftTokenCreatedAt) {
    return false;
  }

  const expiresAt = new Date(caseDoc.draftTokenCreatedAt).getTime() + expiryDays * 24 * 60 * 60 * 1000;

  return Date.now() > expiresAt;
}

async function createDraftCase() {
  const draftToken = generateDraftToken();
  const draft = await Case.create({
    casenumber: generateCaseNumber(),
    draftTokenHash: hashDraftToken(draftToken),
    draftTokenCreatedAt: new Date(),

    caseSubmitted: false,
    readinessStatus: CASE_READINESS_STATUS.INCOMPLETE,

    safetyreport: {},

    primarysource: [],

    patient: {},

    patientmedicalhistory: [],

    patientpastdrugtherapy: [],

    patientdeath: {},

    parent: {},

    reaction: [],

    drugs: [],

    test: [],

    summary: {},

    attachments: [],

    consent: {}
  });

  await writeAuditLog({
    caseId: draft._id,
    actorRole: 'consumer',
    action: 'incomplete',
    metadata: {
      casenumber: draft.casenumber,
      status: getPublicStatus(draft)
    }
  });

  return { caseDoc: draft, draftToken };
}

export async function saveDraftIntake(payload = {}) {
  const draft = await createDraftCase();
  var caseDoc = draft.caseDoc;

  if (!caseDoc) {
    throw new AppError('Failed to create draft case', 500);
  }

  caseDoc = await updateCaseWithPayload(caseDoc, payload);

  await caseDoc.save();

  await writeAuditLog({
    caseId: caseDoc._id,
    actorRole: 'consumer',
    action: 'draft_saved',
    metadata: {
      status: getPublicStatus(caseDoc)
    }
  });

  return {
    case: toSafeCaseResponse(caseDoc),
    draftToken: draft.draftToken
  };
}

export async function updateSavedDraft(caseId = '', payload = {}, draftToken = '') {
  var caseDoc = await getDraftCaseWithToken(caseId, draftToken);

  caseDoc = await updateCaseWithPayload(caseDoc, payload);

  await caseDoc.save();

  await writeAuditLog({
    caseId: caseDoc._id,
    actorRole: 'consumer',
    action: 'draft_saved',
    metadata: {
      status: getPublicStatus(caseDoc)
    }
  });

  return toSafeCaseResponse(caseDoc);
}

export async function submitCase(caseId = '', payload = {}, draftToken = '') {
  let caseDoc;

  if (caseId) {
    caseDoc = await getDraftCaseWithToken(caseId, draftToken);

  } else {
    const draft = await createDraftCase();
    caseDoc = draft.caseDoc;

    if (!caseDoc) {
      throw new AppError('Failed to create draft case', 500);
    }
  }

  caseDoc = await updateCaseWithPayload(caseDoc, payload);

  await validateCaseForSubmission(caseDoc);

  caseDoc.caseSubmitted = true;
  caseDoc.submittedAt = caseDoc.submittedAt || new Date();
  caseDoc.readinessStatus = await computeCaseReadinessStatus(caseDoc);
  caseDoc.draftTokenHash = '';

  await caseDoc.save();

  await writeAuditLog({
    caseId: caseDoc._id,
    actorRole: 'consumer',
    action: 'case_submitted',
    metadata: {
      status: getPublicStatus(caseDoc)
    }
  });

  return toSafeCaseResponse(caseDoc);
}

export async function retrieveDraft(caseId = '', draftToken = '') {
  const caseDoc = await getDraftCaseWithToken(caseId, draftToken);

  return toSafeCaseResponse(caseDoc);
}

async function updateCaseWithPayload(caseDoc, payload) {

  const sanitizedPayload = sanitizeCasePayload(payload);

  for (const section of CASE_WRITABLE_SECTIONS) {
    if (!Object.prototype.hasOwnProperty.call(sanitizedPayload, section)) {
      continue;
    }

    const schemaPath = Case.schema.path(section);

    if (!schemaPath) {
      continue;
    }

    if (isDocumentArraySchema(schemaPath)) {
      caseDoc.set(section, sanitizedPayload[section]);
    } else {
      const currentSectionValue = toPlainObject(caseDoc.get(section));
      const nextSectionValue = {
        ...currentSectionValue,
        ...sanitizedPayload[section]
      };

      caseDoc.set(section, nextSectionValue);
    }
  }
  if (!isSubmitted(caseDoc)) {
    const readinessStatus = await computeCaseReadinessStatus(caseDoc);
    caseDoc.readinessStatus = readinessStatus;
  }

  return caseDoc;
}

function sanitizeCasePayload(payload) {
  const sanitized = {};

  for (const section of CASE_WRITABLE_SECTIONS) {
    if (!Object.prototype.hasOwnProperty.call(payload, section)) {
      continue;
    }

    const schemaPath = Case.schema.path(section);

    if (!schemaPath) {
      continue;
    }

    sanitized[section] = sanitizeValueBySchema(payload[section], schemaPath);
  }

  return sanitized;
}

function sanitizeValueBySchema(value, schemaType) {
  if (value === undefined) {
    return undefined;
  }

  if (isDocumentArraySchema(schemaType)) {
    if (!Array.isArray(value)) {
      return [];
    }

    return value
      .filter((item) => item && typeof item === 'object' && !Array.isArray(item))
      .map((item) => sanitizeObjectBySchema(item, schemaType.schema))
      .filter((item) => hasMeaningfulContent(item));
  }

  if (schemaType.schema) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return {};
    }

    return sanitizeObjectBySchema(value, schemaType.schema);
  }

  return normalizeScalarValue(value, schemaType);
}

function sanitizeObjectBySchema(source, schema) {
  const output = {};

  schema.eachPath((fieldName, fieldSchemaType) => {
    if (SYSTEM_FIELDS.has(fieldName)) {
      return;
    }

    if (!Object.prototype.hasOwnProperty.call(source, fieldName)) {
      return;
    }

    const sanitizedValue = sanitizeValueBySchema(
      source[fieldName],
      fieldSchemaType
    );

    if (sanitizedValue !== undefined) {
      output[fieldName] = sanitizedValue;
    }
  });

  return output;
}

function normalizeScalarValue(value, schemaType) {
  if (value === undefined) {
    return undefined;
  }

  switch (schemaType.instance) {
    case 'String': {
      if (value === null) {
        return null;
      }

      const stringValue = String(value);

      if (stringValue.trim() === '') {
        return schemaType.enumValues?.length ? null : '';
      }

      return stringValue;
    }

    case 'Number': {
      if (value === '' || value === null) {
        return null;
      }

      const numberValue = Number(value);

      return Number.isFinite(numberValue) ? numberValue : null;
    }

    case 'Boolean':
      if (value === 'true') {
        return true;
      }

      if (value === 'false') {
        return false;
      }

      return Boolean(value);

    case 'Date':
      if (value === '' || value === null) {
        return null;
      }

      {
        const dateValue = value instanceof Date ? value : new Date(value);
        return Number.isNaN(dateValue.getTime()) ? null : dateValue;
      }

    case 'ObjectID':
    case 'ObjectId':
      return value || null;

    default:
      return value;
  }
}

function hasMeaningfulContent(value) {
  if (value === undefined || value === null) {
    return false;
  }

  if (typeof value === 'string') {
    return value.trim() !== '';
  }

  if (typeof value === 'number') {
    return Number.isFinite(value);
  }

  if (typeof value === 'boolean') {
    return true;
  }

  if (value instanceof Date) {
    return !Number.isNaN(value.getTime());
  }

  if (Array.isArray(value)) {
    return value.some((item) => hasMeaningfulContent(item));
  }

  if (typeof value === 'object') {
    return Object.values(value).some((item) => hasMeaningfulContent(item));
  }

  return true;
}

function isDocumentArraySchema(schemaType) {
  return Boolean(
    schemaType?.$isMongooseDocumentArray ||
    (schemaType?.instance === 'Array' && schemaType?.schema)
  );
}

function toPlainObject(value) {
  if (!value) {
    return {};
  }

  if (typeof value.toObject === 'function') {
    return value.toObject();
  }

  if (typeof value === 'object' && !Array.isArray(value)) {
    return value;
  }

  return {};
}
