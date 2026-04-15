import mongoose from 'mongoose';

const FollowUpRequestSchema = new mongoose.Schema(
  {
    caseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Case', required: true, index: true },
    requestedByRole: { type: String, default: 'reviewer' },
    questions: [{ type: String }],
    status: { type: String, enum: ['open', 'responded', 'closed'], default: 'open' },
    responseText: { type: String, default: '' }
  },
  { timestamps: true }
);

// TODO: add SLA and reminder scheduling fields.
export const FollowUpRequest = mongoose.model('FollowUpRequest', FollowUpRequestSchema);
