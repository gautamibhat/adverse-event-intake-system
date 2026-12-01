import crypto from 'crypto';
import { env } from '../config/env.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { AppError } from '../utils/appError.js';
import { findActiveUserById, findUserByEmail } from './userService.js';

const TOKEN_VERSION = 1;
let refreshTokenModel = RefreshToken;
let activeUserLookup = findActiveUserById;
let nowProvider = () => Date.now();

function base64UrlEncode(value) {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

function sign(value) {
  return crypto
    .createHmac('sha256', env.authSecret)
    .update(value)
    .digest('base64url');
}

function hashToken(token) {
  return crypto
    .createHash('sha256')
    .update(String(token))
    .digest('hex');
}

function createToken(user, type, ttlSeconds) {
  const now = Math.floor(nowProvider() / 1000);
  const payload = {
    v: TOKEN_VERSION,
    type,
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    permissions: user.permissions,
    mustChangePassword: user.mustChangePassword,
    jti: type === 'refresh' ? crypto.randomUUID() : undefined,
    iat: now,
    exp: now + ttlSeconds
  };

  if (type === 'access' || type === 'refresh') {
    const sv = Number(user.authSessionVersion ?? 0);
    payload.sv = Number.isFinite(sv) && sv >= 0 ? sv : 0;
  }

  const encodedPayload = base64UrlEncode(payload);

  return `${encodedPayload}.${sign(encodedPayload)}`;
}

function verifyToken(token, expectedType) {
  const parts = String(token || '').split('.');
  const [encodedPayload, signature] = parts;

  if (parts.length !== 2 || !encodedPayload || !/^[A-Za-z0-9_-]+$/.test(signature || '')) {
    throw new AppError('Invalid authentication token', 401);
  }

  const expectedSignature = sign(encodedPayload);

  if (
    signature.length !== expectedSignature.length ||
    !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature))
  ) {
    throw new AppError('Invalid authentication token', 401);
  }

  let payload;

  try {
    payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
  } catch (_error) {
    // Ensure malformed payloads are treated as auth failures, not server errors.
    throw new AppError('Invalid authentication token', 401);
  }
  const now = Math.floor(nowProvider() / 1000);

  if (!payload || payload.type !== expectedType || payload.v !== TOKEN_VERSION) {
    throw new AppError('Invalid authentication token', 401);
  }

  if (!payload.exp || payload.exp <= now) {
    throw new AppError('Authentication token expired', 401);
  }

  return payload;
}

function getRefreshTokenQuery(payload, token) {
  return {
    jti: payload.jti,
    tokenHash: hashToken(token)
  };
}

function assertRefreshPayload(payload) {
  if (!payload.jti || !payload.sub) {
    throw new AppError('Invalid authentication token', 401);
  }
}

export async function authenticateCredentials(email, password) {
  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password || password.length > 1024) {
    throw new AppError('Invalid email or password', 401);
  }
  const user = await findUserByEmail(email);

  if (!user || !user.active || !user.verifyPassword(password)) {
    throw new AppError('Invalid email or password', 401);
  }

  return user.toAuthJSON();
}

export function createAccessToken(user, ttlSeconds = env.accessTokenTtlSeconds) {
  return createToken(user, 'access', ttlSeconds);
}

export async function createRefreshToken(user, ttlSeconds = env.refreshTokenTtlSeconds) {
  const refreshToken = createToken(user, 'refresh', ttlSeconds);
  const payload = verifyToken(refreshToken, 'refresh');
  assertRefreshPayload(payload);

  await refreshTokenModel.create({
    jti: payload.jti,
    userId: payload.sub,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(payload.exp * 1000)
  });

  return refreshToken;
}

function assertSessionVersion(payload, user) {
  if (payload.sv === undefined || payload.sv === null || Number(payload.sv) !== Number(user.authSessionVersion ?? 0)) {
    throw new AppError('Session replaced. Please log in again.', 401);
  }
}

export async function verifyAccessToken(token) {
  const payload = verifyToken(token, 'access');

  const user = await activeUserLookup(payload.sub);
  assertSessionVersion(payload, user);

  return user;
}

export async function verifyRefreshToken(token) {
  const payload = verifyToken(token, 'refresh');
  assertRefreshPayload(payload);

  const storedToken = await refreshTokenModel.findOne(getRefreshTokenQuery(payload, token)).select('+tokenHash');

  if (!storedToken || storedToken.revokedAt) {
    throw new AppError('Refresh token is invalid or has been revoked', 401);
  }

  if (storedToken.expiresAt.getTime() <= nowProvider()) {
    throw new AppError('Refresh token expired', 401);
  }

  const user = await activeUserLookup(payload.sub);
  assertSessionVersion(payload, user);
  return user;
}

export async function rotateRefreshToken(token, ttlSeconds = env.refreshTokenTtlSeconds) {
  const payload = verifyToken(token, 'refresh');
  assertRefreshPayload(payload);

  const storedToken = await refreshTokenModel.findOne(getRefreshTokenQuery(payload, token)).select('+tokenHash');

  if (!storedToken || storedToken.revokedAt) {
    throw new AppError('Refresh token is invalid or has been revoked', 401);
  }

  if (storedToken.expiresAt.getTime() <= nowProvider()) {
    throw new AppError('Refresh token expired', 401);
  }

  const user = await activeUserLookup(payload.sub);
  assertSessionVersion(payload, user);
  const refreshToken = await createRefreshToken(user, ttlSeconds);
  storedToken.revokedAt = new Date(nowProvider());
  await storedToken.save();

  return { user, refreshToken };
}

export async function revokeRefreshToken(token) {
  try {
    const payload = verifyToken(token, 'refresh');
    assertRefreshPayload(payload);
    const storedToken = await refreshTokenModel.findOne(getRefreshTokenQuery(payload, token)).select('+tokenHash');

    if (!storedToken || storedToken.revokedAt) {
      return false;
    }

    storedToken.revokedAt = new Date(nowProvider());
    await storedToken.save();
    return true;
  } catch (_error) {
    return false;
  }
}

/** Revoke every active refresh token for this user (e.g. new login elsewhere). */
export async function revokeAllUserRefreshTokens(userId) {
  await refreshTokenModel.updateMany(
    { userId, revokedAt: null },
    { $set: { revokedAt: new Date(nowProvider()) } }
  );
}

export function __setAuthServiceTestDependencies({
  RefreshTokenModel = RefreshToken,
  findActiveUserByIdFn = findActiveUserById,
  now = () => Date.now()
} = {}) {
  refreshTokenModel = RefreshTokenModel;
  activeUserLookup = findActiveUserByIdFn;
  nowProvider = now;
}
