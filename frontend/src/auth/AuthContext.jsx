import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as authApi from '../api/authApi.js';
import { onSessionExpired, setAccessToken } from '../api/client.js';

const AuthContext = createContext(null);
const DEFAULT_IDLE_TIMEOUT_MINUTES = 5;
const ACTIVITY_EVENTS = ['click', 'keydown', 'mousedown', 'mousemove', 'scroll', 'touchstart'];
const ACTIVITY_RECORD_INTERVAL_MS = 5000;
const LAST_ACTIVITY_KEY = 'ae:lastActivityAt';
const SESSION_EVENT_KEY = 'ae:sessionEvent';
let lastActivityWriteAt = 0;

function getLastActivityAt() {
  return Number(window.localStorage.getItem(LAST_ACTIVITY_KEY) || 0);
}

function recordActivity({ force = false } = {}) {
  const now = Date.now();

  if (!force && now - lastActivityWriteAt < ACTIVITY_RECORD_INTERVAL_MS) {
    return;
  }

  lastActivityWriteAt = now;
  window.localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
}

function clearLastActivity() {
  lastActivityWriteAt = 0;
  window.localStorage.removeItem(LAST_ACTIVITY_KEY);
}

function broadcastSessionEvent(type) {
  window.localStorage.setItem(
    SESSION_EVENT_KEY,
    JSON.stringify({
      type,
      at: Date.now(),
      id: crypto.randomUUID()
    })
  );
}

function getIdleTimeoutMs(sessionSettings = {}) {
  const timeoutMinutes = sessionSettings.sessionTimeoutMinutes ?? DEFAULT_IDLE_TIMEOUT_MINUTES;
  return Math.max(timeoutMinutes, DEFAULT_IDLE_TIMEOUT_MINUTES) * 60 * 1000;
}

export function AuthProvider({ children }) {
  const idleTimeoutId = useRef(null);
  const idleCheckIntervalId = useRef(null);
  const [session, setSession] = useState({
    loading: true,
    authenticated: false,
    user: null,
    navigation: [],
    message: ''
  });
  const clearSessionState = useCallback(({ message = '', clearActivity = false } = {}) => {
    setAccessToken('');

    if (clearActivity) {
      clearLastActivity();
    }

    setSession({
      loading: false,
      authenticated: false,
      user: null,
      navigation: [],
      message
    });
  }, []);

  const loadCurrentUser = useCallback(async ({ expiredSession = false } = {}) => {
    setSession((current) => ({ ...current, loading: true }));

    try {
      const nextSession = await authApi.getCurrentUser();

      if (nextSession.authenticated && nextSession.session?.autoSignOutEnabled) {
        const lastActivityAt = getLastActivityAt();

        if (lastActivityAt && Date.now() - lastActivityAt >= getIdleTimeoutMs(nextSession.session)) {
          console.debug('[auth] Session expired while restoring session from storage.');
          await authApi.logout();
          clearSessionState({
            message: 'Your session has expired. Please log in again.',
            clearActivity: true
          });
          broadcastSessionEvent('expired');
          return;
        }
      }

      if (nextSession.authenticated) {
        recordActivity({ force: true });
      }

      setSession({
        ...nextSession,
        loading: false,
        message:
          expiredSession && !nextSession.authenticated
            ? 'Your session has expired. Please log in again.'
            : ''
      });
    } catch (error) {
      // Do not persist a generic "session expired" message here: a 401 on /api/auth/me during
      // cold load (e.g. stale refresh cookie) would re-set it on every refresh. Explicit expiry
      // paths (idle, interceptor, session replaced) already set message before redirect.
      clearSessionState({ message: '' });
    }
  }, [clearSessionState]);

  useEffect(() => {
    loadCurrentUser();
  }, [loadCurrentUser]);

  useEffect(() => {
    if (!session.authenticated || !session.accessToken) {
      return undefined;
    }

    if (!session.session?.autoSignOutEnabled) {
      return undefined;
    }

    const timeoutMs = getIdleTimeoutMs(session.session);

    function scheduleIdleExpiry(delayMs = timeoutMs) {
      window.clearTimeout(idleTimeoutId.current);
      idleTimeoutId.current = window.setTimeout(expireIdleSession, delayMs);
    }

    function scheduleFromLastActivity() {
      const lastActivityAt = getLastActivityAt();
      const elapsed = lastActivityAt ? Date.now() - lastActivityAt : timeoutMs;
      const remainingMs = Math.max(timeoutMs - elapsed, 0);
      scheduleIdleExpiry(remainingMs);
    }

    function hasSessionExpiredByIdle() {
      const lastActivityAt = getLastActivityAt();
      return Boolean(lastActivityAt) && Date.now() - lastActivityAt >= timeoutMs;
    }

    function expireIdleSession() {
      // Keep tabs in sync: if another tab updated activity recently, do not expire this tab.
      if (!hasSessionExpiredByIdle()) {
        scheduleFromLastActivity();
        return;
      }

      console.debug('[auth] Idle timeout reached. Signing out user.');
      authApi.logout().finally(() => {
        clearSessionState({
          message: 'Your session has expired. Please log in again.',
          clearActivity: true
        });
        broadcastSessionEvent('expired');
      });
    }

    function resetIdleTimer() {
      recordActivity();
      scheduleIdleExpiry(timeoutMs);
    }

    function handleStorageEvent(event) {
      if (event.key === LAST_ACTIVITY_KEY) {
        scheduleFromLastActivity();
        return;
      }

      if (event.key !== SESSION_EVENT_KEY || !event.newValue) {
        return;
      }

      try {
        const sessionEvent = JSON.parse(event.newValue);

        if (sessionEvent.type === 'logout' || sessionEvent.type === 'expired') {
          console.debug('[auth] Received cross-tab session event:', sessionEvent.type);
          clearSessionState({
            message:
              sessionEvent.type === 'expired'
                ? 'Your session has expired. Please log in again.'
                : ''
          });
        }
      } catch (_error) {
        // Ignore malformed cross-tab events.
      }
    }

    resetIdleTimer();
    // Defensive check for environments where timeout callbacks may be delayed/throttled.
    idleCheckIntervalId.current = window.setInterval(() => {
      if (hasSessionExpiredByIdle()) {
        expireIdleSession();
      }
    }, 15_000);
    ACTIVITY_EVENTS.forEach((eventName) => {
      window.addEventListener(eventName, resetIdleTimer, { passive: true });
    });
    window.addEventListener('storage', handleStorageEvent);

    return () => {
      window.clearTimeout(idleTimeoutId.current);
      window.clearInterval(idleCheckIntervalId.current);
      ACTIVITY_EVENTS.forEach((eventName) => {
        window.removeEventListener(eventName, resetIdleTimer);
      });
      window.removeEventListener('storage', handleStorageEvent);
    };
  }, [
    clearSessionState,
    session.accessToken,
    session.authenticated,
    session.session?.autoSignOutEnabled,
    session.session?.sessionTimeoutMinutes
  ]);

  useEffect(() => {
    onSessionExpired((message) => {
      console.debug('[auth] API interceptor reported expired session.');
      clearSessionState({ message });
      broadcastSessionEvent('expired');
    });

    return () => onSessionExpired(null);
  }, [clearSessionState]);

  const signIn = useCallback(async (credentials) => {
    const nextSession = await authApi.login(credentials);
    recordActivity({ force: true });
    setSession({ ...nextSession, loading: false, message: '' });
    return nextSession;
  }, []);

  const signOut = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      // Always clear local auth state even if server logout fails.
      clearSessionState({ clearActivity: true });
      broadcastSessionEvent('logout');
      console.debug('[auth] User signed out and local session cleared.');
    }
  }, [clearSessionState]);

  const changePassword = useCallback(async (payload) => {
    const nextSession = await authApi.changePassword(payload);
    setSession({ ...nextSession, loading: false, message: '' });
    return nextSession;
  }, []);

  const dismissAuthMessage = useCallback(() => {
    setSession((current) => ({ ...current, message: '' }));
  }, []);

  const value = useMemo(
    () => ({
      ...session,
      changePassword,
      dismissAuthMessage,
      signIn,
      signOut,
      reloadCurrentUser: loadCurrentUser
    }),
    [changePassword, dismissAuthMessage, loadCurrentUser, session, signIn, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }

  return context;
}
