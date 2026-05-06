import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const currentFilePath = fileURLToPath(import.meta.url);
const backendRoot = path.resolve(path.dirname(currentFilePath), '../..');

dotenv.config({ path: path.join(backendRoot, '.env') });

const AUTH_SECRET_MIN_LENGTH = 32;
const AUTH_SECRET_PLACEHOLDER_PATTERNS = [
  /^$/,
  /placeholder/i,
  /replace/i,
  /change[-_ ]?me/i,
  /development[-_ ]?only/i,
  /example/i,
  /generate/i,
  /your[-_ ]?auth[-_ ]?secret/i
];

const configuredClientUrl = process.env.CLIENT_URL ?? process.env.CLIENT_ORIGIN;

const defaultClientOrigins = [
  configuredClientUrl ?? 'http://localhost:5173',
  'http://localhost:5173',
  'http://127.0.0.1:5173'
];

function parseDurationSeconds(value, fallbackSeconds) {
  if (!value) {
    return fallbackSeconds;
  }

  if (/^\d+$/.test(value)) {
    return Number(value);
  }

  const match = value.match(/^(\d+)([smhd])$/i);

  if (!match) {
    return fallbackSeconds;
  }

  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers = {
    s: 1,
    m: 60,
    h: 60 * 60,
    d: 24 * 60 * 60
  };

  return amount * multipliers[unit];
}

function parsePositiveInteger(value, fallback) {
  const parsedValue = Number(value);

  if (!Number.isInteger(parsedValue) || parsedValue <= 0) {
    return fallback;
  }

  return parsedValue;
}

function validateAuthSecret(value) {
  const authSecret = String(value || '').trim();

  if (!authSecret) {
    throw new Error('AUTH_SECRET is required. Copy backend/.env.example to backend/.env and set a strong local value.');
  }

  if (authSecret.length < AUTH_SECRET_MIN_LENGTH) {
    throw new Error(`AUTH_SECRET must be at least ${AUTH_SECRET_MIN_LENGTH} characters long.`);
  }

  if (AUTH_SECRET_PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(authSecret))) {
    throw new Error('AUTH_SECRET still appears to be a placeholder. Generate a strong local value before starting the backend.');
  }

  return authSecret;
}

function requiredLocalSecret(name, value) {
  const cleanValue = String(value || '').trim();

  if (!cleanValue) {
    throw new Error(`${name} must be set in backend/.env for this command. Do not commit it.`);
  }

  return cleanValue;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 4000),
  mongoUri: process.env.MONGO_URI ?? 'mongodb://127.0.0.1:27017/ae-assist',
  clientOrigin: configuredClientUrl ?? 'http://localhost:5173',
  clientOrigins: (process.env.CLIENT_ORIGINS
    ? process.env.CLIENT_ORIGINS.split(',')
    : defaultClientOrigins)
    .map((origin) => origin.trim())
    .filter((origin, index, origins) => origin && origins.indexOf(origin) === index),
  authSecret: validateAuthSecret(process.env.AUTH_SECRET),
  refreshTokenCookieName: process.env.REFRESH_TOKEN_COOKIE_NAME ?? 'ae_refresh_token',
  accessTokenTtlSeconds: parseDurationSeconds(
    process.env.JWT_EXPIRES_IN ?? process.env.ACCESS_TOKEN_TTL_SECONDS,
    300
  ),
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  cookieSameSite: process.env.COOKIE_SAME_SITE ?? (process.env.COOKIE_SECURE === 'true' ? 'none' : 'lax'),
  refreshTokenTtlSeconds: parseDurationSeconds(
    process.env.REFRESH_TOKEN_EXPIRES_IN ?? process.env.REFRESH_TOKEN_TTL_SECONDS,
    604800
  ),
  jsonBodyLimit: process.env.JSON_BODY_LIMIT ?? '1mb',
  uploadDir: process.env.UPLOAD_DIR ?? 'uploads',
  openFdaApiKey: process.env.OPENFDA_API_KEY ?? '',
  externalApiTimeoutMs: parsePositiveInteger(process.env.EXTERNAL_API_TIMEOUT_MS, 6000),
  seedDevUsers: process.env.SEED_DEV_USERS === 'true',
  defaultAdminEmail: process.env.DEFAULT_ADMIN_EMAIL ?? 'admin@example.com',
  defaultAdminPassword: process.env.DEFAULT_ADMIN_PASSWORD ?? '',
  defaultReviewerEmail: process.env.DEFAULT_REVIEWER_EMAIL ?? 'reviewer@example.com',
  defaultReviewerPassword: process.env.DEFAULT_REVIEWER_PASSWORD ?? '',
  defaultReviewer2Email: process.env.DEFAULT_REVIEWER2_EMAIL ?? 'reviewer2@example.com',
  defaultReviewer2Password: process.env.DEFAULT_REVIEWER2_PASSWORD ?? '',
  seedAdminEmail: process.env.SEED_ADMIN_EMAIL ?? '',
  seedAdminName: process.env.SEED_ADMIN_NAME ?? '',
  seedAdminPassword: process.env.SEED_ADMIN_PASSWORD ?? '',
  resetAdminEmail: process.env.RESET_ADMIN_EMAIL ?? '',
  resetAdminPassword: process.env.RESET_ADMIN_PASSWORD ?? ''
};

export function getRequiredLocalSecret(name) {
  return requiredLocalSecret(name, process.env[name]);
}
