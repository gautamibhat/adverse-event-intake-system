import dotenv from 'dotenv';

dotenv.config();

if (process.env.NODE_ENV === 'production' && !process.env.AUTH_SECRET) {
  throw new Error('AUTH_SECRET is required in production.');
}

const defaultClientOrigins = [
  process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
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

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 4000),
  mongoUri: process.env.MONGO_URI ?? 'mongodb://127.0.0.1:27017/ae-assist',
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
  clientOrigins: (process.env.CLIENT_ORIGINS
    ? process.env.CLIENT_ORIGINS.split(',')
    : defaultClientOrigins)
    .map((origin) => origin.trim())
    .filter((origin, index, origins) => origin && origins.indexOf(origin) === index),
  authSecret: process.env.AUTH_SECRET ?? 'development-only-change-me',
  refreshTokenCookieName: process.env.REFRESH_TOKEN_COOKIE_NAME ?? 'ae_refresh_token',
  accessTokenTtlSeconds: parseDurationSeconds(
    process.env.JWT_EXPIRES_IN ?? process.env.ACCESS_TOKEN_TTL_SECONDS,
    900
  ),
  refreshTokenTtlSeconds: parseDurationSeconds(
    process.env.REFRESH_TOKEN_EXPIRES_IN ?? process.env.REFRESH_TOKEN_TTL_SECONDS,
    604800
  ),
  jsonBodyLimit: process.env.JSON_BODY_LIMIT ?? '1mb',
  uploadDir: process.env.UPLOAD_DIR ?? 'uploads',
  seedDevUsers: process.env.SEED_DEV_USERS === 'true',
  defaultAdminEmail: process.env.DEFAULT_ADMIN_EMAIL ?? 'admin@example.com',
  defaultAdminPassword: process.env.DEFAULT_ADMIN_PASSWORD ?? 'AdminPassword123',
  defaultReviewerEmail: process.env.DEFAULT_REVIEWER_EMAIL ?? 'reviewer@example.com',
  defaultReviewerPassword: process.env.DEFAULT_REVIEWER_PASSWORD ?? 'ReviewerPassword123',
  seedAdminEmail: process.env.SEED_ADMIN_EMAIL ?? '',
  seedAdminName: process.env.SEED_ADMIN_NAME ?? '',
  seedAdminPassword: process.env.SEED_ADMIN_PASSWORD ?? ''
};
