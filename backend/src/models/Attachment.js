import mongoose from 'mongoose';

// Embedded on Case.attachments; attachments are not stored in a separate collection.
export const AttachmentSchema = new mongoose.Schema(
  {
    caseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Case', required: true, index: true },
    fileName: { type: String, required: true },
    fileType: { type: String, default: '' },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    storageKey: { type: String, default: '' },
    storageUri: { type: String, required: true },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    uploadedBy: { type: String, trim: true, default: 'consumer' },
    uploadedAt: { type: Date, default: Date.now },
    category: { type: String, default: 'supporting_document' }
  },
  { timestamps: true }
);
