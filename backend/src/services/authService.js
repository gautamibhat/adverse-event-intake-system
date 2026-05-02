import crypto from 'crypto';
import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';
import { findActiveUserById, findUserByEmail } from './userService.js';

const TOKEN_VERSION = 1;

function base64UrlEncode(value) {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

function sign(value) {
  return crypto
    .createHmac('sha256', env.authSecret)
    .update(value)
    .digest('base64url');
}

function createToken(user, type, ttlSeconds) {
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    v: TOKEN_VERSION,
    type,
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    permissions: user.permissions,
    mustChangePassword: user.mustChangePassword,
    iat: now,
    exp: now + ttlSeconds
  };
  const encodedPayload = base64UrlEncode(payload);

  return `${encodedPayload}.${sign(encodedPayload)}`;
}

function verifyToken(token, expectedType) {
  const [encodedPayload, signature] = String(token || '').split('.');

  if (!encodedPayload || !signature) {
    throw new AppError('Invalid authentication token', 401);
  }

  const expectedSignature = sign(encodedPayload);

  if (
    signature.length !== expectedSignature.length ||
    !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature))
  ) {
    throw new AppError('Invalid authentication token', 401);
  }

  const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
  const now = Math.floor(Date.now() / 1000);

  if (payload.type !== expectedType || payload.v !== TOKEN_VERSION) {
    throw new AppError('Invalid authentication token', 401);
  }

  if (!payload.exp || payload.exp <= now) {
    throw new AppError('Authentication token expired', 401);
  }

  return payload;
}

export async function authenticateCredentials(email, password) {
  const user = await findUserByEmail(email);

  if (!user || !user.active || !user.verifyPassword(password)) {
    throw new AppError('Invalid email or password', 401);
  }

  return user.toAuthJSON();
}

export function createAccessToken(user, ttlSeconds = env.accessTokenTtlSeconds) {
  return createToken(user, 'access', ttlSeconds);
}

export function createRefreshToken(user, ttlSeconds = env.refreshTokenTtlSeconds) {
  return createToken(user, 'refresh', ttlSeconds);
}

export async function verifyAccessToken(token) {
  const payload = verifyToken(token, 'access');
  return findActiveUserById(payload.sub);
}

export async function verifyRefreshToken(token) {
  const payload = verifyToken(token, 'refresh');
  return findActiveUserById(payload.sub);
}
