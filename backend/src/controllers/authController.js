import { env } from '../config/env.js';
import { getNavigationForUser } from '../config/navigation.js';
import {
  authenticateCredentials,
  createAccessToken,
  createRefreshToken,
  verifyAccessToken,
  verifyRefreshToken
} from '../services/authService.js';

function refreshCookieOptions() {
  return {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: 'lax',
    maxAge: env.refreshTokenTtlSeconds * 1000,
    path: '/api/auth'
  };
}

function clearRefreshCookie(res) {
  res.clearCookie(env.refreshTokenCookieName, {
    ...refreshCookieOptions(),
    maxAge: undefined
  });
}

function getBearerToken(req) {
  const header = req.header('authorization') || '';
  return header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : '';
}

function buildSessionPayload(user = null, accessToken = null) {
  return {
    authenticated: Boolean(user),
    user,
    accessToken,
    navigation: getNavigationForUser(user)
  };
}

export async function login(req, res, next) {
  try {
    const user = await authenticateCredentials(req.body?.email, req.body?.password);
    const accessToken = createAccessToken(user);
    const refreshToken = createRefreshToken(user);

    res.cookie(env.refreshTokenCookieName, refreshToken, refreshCookieOptions());
    res.status(200).json(buildSessionPayload(user, accessToken));
  } catch (error) {
    next(error);
  }
}

export async function logout(_req, res) {
  clearRefreshCookie(res);
  res.status(204).send();
}

export async function getCurrentUser(req, res, next) {
  try {
    const bearerToken = getBearerToken(req);
    let user = null;

    if (bearerToken) {
      user = await verifyAccessToken(bearerToken);
      return res.status(200).json(buildSessionPayload(user, bearerToken));
    }

    const refreshToken = req.cookies?.[env.refreshTokenCookieName];

    if (!refreshToken) {
      return res.status(200).json(buildSessionPayload());
    }

    user = await verifyRefreshToken(refreshToken);
    const accessToken = createAccessToken(user);

    res.status(200).json(buildSessionPayload(user, accessToken));
  } catch (error) {
    clearRefreshCookie(res);
    next(error);
  }
}

export function getPublicNavigation(_req, res) {
  res.status(200).json({
    authenticated: false,
    user: null,
    navigation: getNavigationForUser()
  });
}
