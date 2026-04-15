import { AuditLog } from '../models/AuditLog.js';

export async function writeAuditLog({ caseId, actorRole, action, metadata = {} }) {
  await AuditLog.create({ caseId, actorRole, action, metadata });
}
