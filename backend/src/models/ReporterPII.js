import mongoose from 'mongoose';

const ReporterPIISchema = new mongoose.Schema(
  {
    caseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Case', required: true, index: true },
    fullName: { type: String, default: '' },
    email: { type: String, default: '' },
    phone: { type: String, default: '' },
    address: { type: String, default: '' }
  },
  { timestamps: true }
);

// TODO: add field-level encryption approach before storing sensitive PII.
export const ReporterPII = mongoose.model('ReporterPII', ReporterPIISchema);
