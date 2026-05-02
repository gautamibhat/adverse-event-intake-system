import mongoose from 'mongoose';

export const AttachmentSchema = new mongoose.Schema(
  {
    caseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Case', required: true, index: true },
    fileName: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    storageUri: { type: String, required: true },
    category: { type: String, default: 'supporting_document' }
  },
  { timestamps: true }
);

// TODO: Replace local URI pattern with cloud storage integration.
// export const Attachment = mongoose.model('Attachment', AttachmentSchema);
