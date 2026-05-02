import mongoose from 'mongoose';

const { Schema } = mongoose;

const FormFieldOverrideSchema = new Schema(
  {
    formId: { type: String, required: true, index: true },
    configVersion: { type: Number, required: true, index: true },
    sectionId: { type: String, required: true, index: true },
    fieldPath: { type: String, required: true, index: true },
    requiredOverride: { type: Boolean, default: null },
    enabledOverride: { type: Boolean, default: null },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null }
  },
  {
    timestamps: true
  }
);

FormFieldOverrideSchema.index(
  { formId: 1, configVersion: 1, fieldPath: 1 },
  { unique: true }
);

export const FormFieldOverride = mongoose.model('FormFieldOverride', FormFieldOverrideSchema);
