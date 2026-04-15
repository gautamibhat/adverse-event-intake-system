import { randomUUID } from 'crypto';
import { Case } from '../models/Case.js';
import { AppError } from '../utils/appError.js';
import { evaluateCaseFlags } from './caseStatusService.js';
import { writeAuditLog } from './auditService.js';

export async function createDraftCase() {
  const draft = await Case.create({
    caseNumber: `AE-${new Date().getFullYear()}-${randomUUID().slice(0, 8).toUpperCase()}`,
    products: [{ role: 'suspect', name: '' }],
    events: [{ descriptionVerbatim: '' }]
  });

  await writeAuditLog({
    caseId: draft._id,
    actorRole: 'consumer',
    action: 'draft_created'
  });

  return draft;
}

export async function saveDraftIntake(caseId, payload) {
  const caseDoc = await Case.findById(caseId);
  if (!caseDoc) throw new AppError('Case not found', 404);

  caseDoc.reporter = { ...caseDoc.reporter.toObject(), ...payload.reporter };
  caseDoc.patient = { ...caseDoc.patient.toObject(), ...payload.patient };
  caseDoc.products = payload.products?.length ? payload.products : caseDoc.products;
  caseDoc.events = payload.events?.length ? payload.events : caseDoc.events;
  caseDoc.consent = { ...caseDoc.consent.toObject(), ...payload.consent };

  Object.assign(caseDoc, evaluateCaseFlags(caseDoc));
  await caseDoc.save();

  await writeAuditLog({
    caseId: caseDoc._id,
    actorRole: 'consumer',
    action: 'draft_saved',
    metadata: { status: caseDoc.status }
  });

  return caseDoc;
}

export async function submitCase(caseId) {
  const caseDoc = await Case.findById(caseId);
  if (!caseDoc) throw new AppError('Case not found', 404);

  Object.assign(caseDoc, evaluateCaseFlags(caseDoc));

  if (!caseDoc.minValid) {
    throw new AppError('Cannot submit: case is missing minimum valid elements', 400, {
      requiredElements: ['identifiable patient', 'identifiable reporter', 'suspect product', 'adverse event or death report']
    });
  }

  caseDoc.submittedAt = new Date();
  await caseDoc.save();

  await writeAuditLog({
    caseId: caseDoc._id,
    actorRole: 'consumer',
    action: 'case_submitted',
    metadata: { status: caseDoc.status }
  });

  return caseDoc;
}

export async function getCaseById(caseId) {
  const caseDoc = await Case.findById(caseId).lean();
  if (!caseDoc) throw new AppError('Case not found', 404);
  return caseDoc;
}
