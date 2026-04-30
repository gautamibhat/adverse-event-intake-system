import { randomUUID } from 'crypto';
import { Case } from '../models/Case.js';
import { AppError } from '../utils/appError.js';
import { writeAuditLog } from './auditService.js';
import { validateCaseForSubmission } from './caseValidationService.js';
import { evaluateCaseFlags } from './caseStatusService.js';
import { CASE_STATUS_MAP } from '../constants/referenceData.js';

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
  'attachments',
  'consent'
];

const SYSTEM_FIELDS = new Set([
  '_id',
  'id',
  '__v',
  'uuid',
  'casenumber',
  'status',
  'auditTrail',
  'createdAt',
  'updatedAt'
]);

function generateCaseNumber() {
  return `AE-${new Date().getFullYear()}-${randomUUID()
    .slice(0, 8)
    .toUpperCase()}`;
}

async function createDraftCase() {
  const draft = await Case.create({
    casenumber: generateCaseNumber(),

    status: CASE_STATUS_MAP.INCOMPLETE,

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
      status: draft.status
    }
  });

  return draft;
}

export async function saveDraftIntake(payload = {}) {
  var caseDoc = await createDraftCase();

  if (!caseDoc) {
    throw new AppError('Failed to create draft case', 500);
  }

  caseDoc = updateCaseWithPayload(caseDoc, payload);

  await caseDoc.save();

  await writeAuditLog({
    caseId: caseDoc._id,
    actorRole: 'consumer',
    action: 'draft_saved',
    metadata: {
      status: caseDoc.status
    }
  });

  return caseDoc;
}

export async function updateSavedDraft(caseId = '', payload = {}) {
  var caseDoc = await Case.findOne({ casenumber: caseId });

  if (!caseDoc) {
    throw new AppError('Case not found', 404);
  }

  caseDoc = updateCaseWithPayload(caseDoc, payload);

  await caseDoc.save();

  await writeAuditLog({
    caseId: caseDoc._id,
    actorRole: 'consumer',
    action: 'draft_saved',
    metadata: {
      status: caseDoc.status
    }
  });

  return caseDoc;
}

export async function submitCase(caseId = '', payload = {}) {
  let caseDoc;

  if (caseId) {
    caseDoc = await Case.findOne({ casenumber: caseId });

    if (!caseDoc) {
      throw new AppError('Case not found', 404);
    }

  } else {
    caseDoc = await createDraftCase();

    if (!caseDoc) {
      throw new AppError('Failed to create draft case', 500);
    }
  }

  caseDoc = updateCaseWithPayload(caseDoc, payload);

  if (caseDoc.status === CASE_STATUS_MAP.SUBMITTED) {
    return caseDoc;
  }

  const minimumValidity = validateCaseForSubmission(caseDoc);

  if (!minimumValidity.isValid) {
    throw new AppError(
      'Cannot submit: case is missing minimum valid elements',
      400
    );
  }

  caseDoc.status = CASE_STATUS_MAP.SUBMITTED;

  await caseDoc.save();

  await writeAuditLog({
    caseId: caseDoc._id,
    actorRole: 'consumer',
    action: 'case_submitted',
    metadata: {
      status: caseDoc.status
    }
  });

  return caseDoc;
}

export async function getCaseById(caseId) {
  const caseDoc = await Case.findOne({ casenumber: caseId });

  if (!caseDoc) {
    throw new AppError('Case not found', 404);
  }

  return caseDoc;
}

function updateCaseWithPayload(caseDoc, payload) {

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
  caseDoc.status = evaluateCaseFlags(caseDoc).status;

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

      return value;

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
