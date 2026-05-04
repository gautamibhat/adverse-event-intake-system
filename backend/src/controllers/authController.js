import { env } from '../config/env.js';
import { getNavigationForUser } from '../config/navigation.js';
import {
  authenticateCredentials,
  createAccessToken,
  createRefreshToken,
  revokeAllUserRefreshTokens,
  revokeRefreshToken,
  rotateRefreshToken,
  verifyAccessToken,
} from '../services/authService.js';
import { writeAuditLog } from '../services/auditService.js';
import { changeOwnPassword, incrementAuthSessionVersionForLogin } from '../services/userService.js';
import { getSystemSettings } from '../services/systemSettingsService.js';

function refreshCookieOptions(refreshTokenTtlSeconds = env.refreshTokenTtlSeconds) {
  const isProduction = env.nodeEnv === 'production';

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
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

function buildSessionPayload(user = null, accessToken = null, session = null) {
  return {
    authenticated: Boolean(user),
    user,
    accessToken,
    navigation: getNavigationForUser(user),
    session
  };
}

export async function login(req, res, next) {
  try {
    const authUser = await authenticateCredentials(req.body?.email, req.body?.password);
    const settings = await getSystemSettings();
    const user = await incrementAuthSessionVersionForLogin(authUser.id);
    // Single active refresh session: new login invalidates refresh tokens from other devices/tabs.
    await revokeAllUserRefreshTokens(user.id);
    const accessToken = createAccessToken(user, settings.session.accessTokenTtlSeconds);
    const refreshTokenTtlSeconds = settings.session.refreshTokenTtlSeconds;
    const refreshToken = await createRefreshToken(user, refreshTokenTtlSeconds);

    res.cookie(
      env.refreshTokenCookieName,
      refreshToken,
      refreshCookieOptions(refreshTokenTtlSeconds)
    );
    await writeAuditLog({
      actor: user,
      action: 'user_login',
      entityType: 'user',
      entityId: user.id
    });
    res.status(200).json(buildSessionPayload(user, accessToken, settings.session));
  } catch (error) {
    next(error);
  }
}

export async function logout(req, res) {
  const refreshToken = req.cookies?.[env.refreshTokenCookieName];

  if (refreshToken) {
    await revokeRefreshToken(refreshToken);
  }

  clearRefreshCookie(res);
  res.status(204).send();
}

export async function getCurrentUser(req, res, next) {
  try {
    const bearerToken = getBearerToken(req);
    let user = null;

    if (bearerToken) {
      user = await verifyAccessToken(bearerToken);
      const settings = await getSystemSettings();
      return res.status(200).json(buildSessionPayload(user, bearerToken, settings.session));
    }

    const refreshToken = req.cookies?.[env.refreshTokenCookieName];

    if (!refreshToken) {
      return res.status(200).json(buildSessionPayload());
    }

    const settings = await getSystemSettings();
    const refreshTokenTtlSeconds = settings.session.refreshTokenTtlSeconds;
    const rotatedSession = await rotateRefreshToken(refreshToken, refreshTokenTtlSeconds);

    user = rotatedSession.user;
    const accessToken = createAccessToken(user, settings.session.accessTokenTtlSeconds);

    res.cookie(
      env.refreshTokenCookieName,
      rotatedSession.refreshToken,
      refreshCookieOptions(refreshTokenTtlSeconds)
    );
    res.status(200).json(buildSessionPayload(user, accessToken, settings.session));
  } catch (error) {
    clearRefreshCookie(res);
    next(error);
  }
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
    const existingRefreshToken = req.cookies?.[env.refreshTokenCookieName];
    const refreshTokenTtlSeconds = settings.session.refreshTokenTtlSeconds;
    const refreshToken = await createRefreshToken(user, refreshTokenTtlSeconds);

    if (existingRefreshToken) {
      await revokeRefreshToken(existingRefreshToken);
    }

    res.cookie(
      env.refreshTokenCookieName,
      refreshToken,
      refreshCookieOptions(refreshTokenTtlSeconds)
    );
    res.status(200).json(buildSessionPayload(user, accessToken, settings.session));
  } catch (error) {
    next(error);
  }
}
