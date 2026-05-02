import { env } from '../config/env.js';
import { SystemSettings } from '../models/SystemSettings.js';
import { AppError } from '../utils/appError.js';

const SETTINGS_KEY = 'default';

export const DEFAULT_SYSTEM_SETTINGS = Object.freeze({
  sessionTimeoutMinutes: Math.max(Math.round(env.accessTokenTtlSeconds / 60), 5),
  rememberedSessionDays: Math.max(Math.round(env.refreshTokenTtlSeconds / 86400), 1),
  autoSignOutEnabled: true,
  minimumPasswordLength: 10,
  passwordRequireUppercase: true,
  passwordRequireLowercase: true,
  passwordRequireNumber: true,
  passwordRequireSpecialCharacter: false,
  mustChangePasswordOnFirstLogin: true,
  draftExpiryDays: null,
  draftTokenRequired: true,
  guestCanEditSubmittedCases: false
});

function toSafeSettings(settingsDoc) {
  const settings = settingsDoc?.toObject ? settingsDoc.toObject() : settingsDoc;

  return {
    session: {
      sessionTimeoutMinutes: settings.sessionTimeoutMinutes,
      rememberedSessionDays: settings.rememberedSessionDays,
      autoSignOutEnabled: settings.autoSignOutEnabled,
      accessTokenTtlSeconds: settings.sessionTimeoutMinutes * 60,
      refreshTokenTtlSeconds: settings.rememberedSessionDays * 24 * 60 * 60,
      expiryDescription: 'Internal users are signed out automatically when their session expires.'
    },
    passwordPolicy: {
      minimumLength: settings.minimumPasswordLength,
      requiresUppercase: settings.passwordRequireUppercase,
      requiresLowercase: settings.passwordRequireLowercase,
      requiresNumber: settings.passwordRequireNumber,
      requiresSpecialCharacter: settings.passwordRequireSpecialCharacter,
      mustChangePasswordOnFirstLogin: settings.mustChangePasswordOnFirstLogin
    },
    draft: {
      expiryDays: settings.draftExpiryDays,
      expiry: settings.draftExpiryDays ? `${settings.draftExpiryDays} day(s)` : null,
      tokenRequired: settings.draftTokenRequired,
      guestCanEditSubmittedCases: settings.guestCanEditSubmittedCases
    },
    updatedAt: settings.updatedAt
  };
}

function normalizeBoolean(value, fallback) {
  return value === undefined ? fallback : Boolean(value);
}

function normalizeInteger(value, { min, max, nullable = false, fallback }) {
  if ((value === '' || value === null || value === undefined) && nullable) {
    return null;
  }

  const numberValue = Number(value ?? fallback);

  if (!Number.isInteger(numberValue) || numberValue < min || numberValue > max) {
    throw new AppError(`Value must be a whole number between ${min} and ${max}`, 400);
  }

  return numberValue;
}

export async function getSystemSettingsDocument() {
  return SystemSettings.findOneAndUpdate(
    { key: SETTINGS_KEY },
    { $setOnInsert: { key: SETTINGS_KEY, ...DEFAULT_SYSTEM_SETTINGS } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
}

export async function getSystemSettings() {
  return toSafeSettings(await getSystemSettingsDocument());
}

export async function updateSystemSettings(payload = {}) {
  const current = await getSystemSettingsDocument();
  const updates = {};

  if (payload.session) {
    updates.sessionTimeoutMinutes = normalizeInteger(payload.session.sessionTimeoutMinutes, {
      min: 5,
      max: 1440,
      fallback: current.sessionTimeoutMinutes
    });
    updates.rememberedSessionDays = normalizeInteger(payload.session.rememberedSessionDays, {
      min: 1,
      max: 30,
      fallback: current.rememberedSessionDays
    });
    updates.autoSignOutEnabled = normalizeBoolean(
      payload.session.autoSignOutEnabled,
      current.autoSignOutEnabled
    );
  }

  if (payload.passwordPolicy) {
    updates.minimumPasswordLength = normalizeInteger(payload.passwordPolicy.minimumLength, {
      min: 10,
      max: 128,
      fallback: current.minimumPasswordLength
    });
    updates.passwordRequireUppercase = normalizeBoolean(
      payload.passwordPolicy.requiresUppercase,
      current.passwordRequireUppercase
    );
    updates.passwordRequireLowercase = normalizeBoolean(
      payload.passwordPolicy.requiresLowercase,
      current.passwordRequireLowercase
    );
    updates.passwordRequireNumber = normalizeBoolean(
      payload.passwordPolicy.requiresNumber,
      current.passwordRequireNumber
    );
    updates.passwordRequireSpecialCharacter = normalizeBoolean(
      payload.passwordPolicy.requiresSpecialCharacter,
      current.passwordRequireSpecialCharacter
    );
    updates.mustChangePasswordOnFirstLogin = normalizeBoolean(
      payload.passwordPolicy.mustChangePasswordOnFirstLogin,
      current.mustChangePasswordOnFirstLogin
    );
  }

  if (payload.draft) {
    updates.draftExpiryDays = normalizeInteger(payload.draft.expiryDays, {
      min: 1,
      max: 365,
      nullable: true,
      fallback: current.draftExpiryDays
    });
    updates.draftTokenRequired = true;
    updates.guestCanEditSubmittedCases = false;
  }

  const updated = await SystemSettings.findOneAndUpdate(
    { key: SETTINGS_KEY },
    { $set: updates },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );

  return toSafeSettings(updated);
}
