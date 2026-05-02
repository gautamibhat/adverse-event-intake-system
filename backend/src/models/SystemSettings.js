import mongoose from 'mongoose';

const { Schema } = mongoose;

const SystemSettingsSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: 'default' },
    sessionTimeoutMinutes: { type: Number, min: 5, max: 1440, default: 15 },
    rememberedSessionDays: { type: Number, min: 1, max: 30, default: 7 },
    autoSignOutEnabled: { type: Boolean, default: true },
    minimumPasswordLength: { type: Number, min: 10, max: 128, default: 10 },
    passwordRequireUppercase: { type: Boolean, default: true },
    passwordRequireLowercase: { type: Boolean, default: true },
    passwordRequireNumber: { type: Boolean, default: true },
    passwordRequireSpecialCharacter: { type: Boolean, default: false },
    mustChangePasswordOnFirstLogin: { type: Boolean, default: true },
    draftExpiryDays: { type: Number, min: 1, max: 365, default: null },
    draftTokenRequired: { type: Boolean, default: true },
    guestCanEditSubmittedCases: { type: Boolean, default: false }
  },
  {
    timestamps: true
  }
);

export const SystemSettings = mongoose.model('SystemSettings', SystemSettingsSchema);
