import { AuditLog } from '../models/AuditLog.js';

export async function writeAuditLog({
  actor = null,
  actorRole,
  action,
  caseId = null,
  entityType = caseId ? 'case' : '',
  entityId = '',
  metadata = {}
}) {
  await AuditLog.create({
    caseId,
    actorId: actor?.id || null,
    actorName: actor?.name || '',
    actorEmail: actor?.email || '',
    actorRole: actor?.role || actorRole || 'system',
    action,
    entityType,
    entityId,
    metadata
  });
}

export async function listAuditLogs({ limit = 100 } = {}) {
  const logs = await AuditLog.find({})
    .sort({ createdAt: -1 })
    .limit(Math.min(Number(limit) || 100, 250));

  return logs.map((log) => ({
    id: log._id.toString(),
    createdAt: log.createdAt,
    actor: {
      id: log.actorId?.toString() || null,
      name: log.actorName,
      email: log.actorEmail,
      role: log.actorRole
    },
    action: log.action,
    entityType: log.entityType,
    entityId: log.entityId || log.caseId?.toString() || '',
    details: log.metadata || {}
  }));
}
