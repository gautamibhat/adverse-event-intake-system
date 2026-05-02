import { env } from '../config/env.js';
import { getNavigationForUser } from '../config/navigation.js';
import {
  authenticateCredentials,
  createAccessToken,
  createRefreshToken,
  verifyAccessToken,
  verifyRefreshToken
} from '../services/authService.js';
import { writeAuditLog } from '../services/auditService.js';
import { changeOwnPassword } from '../services/userService.js';
import { getSystemSettings } from '../services/systemSettingsService.js';

function refreshCookieOptions(refreshTokenTtlSeconds = env.refreshTokenTtlSeconds) {
  return {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: 'lax',
    maxAge: refreshTokenTtlSeconds * 1000,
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
    const settings = await getSystemSettings();
    const accessToken = createAccessToken(user, settings.session.accessTokenTtlSeconds);
    const refreshToken = createRefreshToken(user, settings.session.refreshTokenTtlSeconds);

    res.cookie(
      env.refreshTokenCookieName,
      refreshToken,
      refreshCookieOptions(settings.session.refreshTokenTtlSeconds)
    );
    await writeAuditLog({
      actor: user,
      action: 'user_login',
      entityType: 'user',
      entityId: user.id
    });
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
    const settings = await getSystemSettings();
    const accessToken = createAccessToken(user, settings.session.accessTokenTtlSeconds);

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

export async function changePassword(req, res, next) {
  try {
    const user = await changeOwnPassword(
      req.user.id,
      req.body?.currentPassword,
      req.body?.newPassword
    );
    const settings = await getSystemSettings();
    const accessToken = createAccessToken(user, settings.session.accessTokenTtlSeconds);
    const refreshToken = createRefreshToken(user, settings.session.refreshTokenTtlSeconds);

    res.cookie(
      env.refreshTokenCookieName,
      refreshToken,
      refreshCookieOptions(settings.session.refreshTokenTtlSeconds)
    );
    res.status(200).json(buildSessionPayload(user, accessToken));
  } catch (error) {
    next(error);
  }
}
