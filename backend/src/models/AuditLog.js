import mongoose from 'mongoose';

const AuditLogSchema = new mongoose.Schema(
  {
    caseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Case', default: null, index: true },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    actorName: { type: String, trim: true, default: '' },
    actorEmail: { type: String, trim: true, default: '' },
    actorRole: { type: String, required: true },
    action: { type: String, required: true },
    entityType: { type: String, trim: true, default: 'case', index: true },
    entityId: { type: String, trim: true, default: '' },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} }
  },
  { timestamps: true }
);

export const AuditLog = mongoose.model('AuditLog', AuditLogSchema);
