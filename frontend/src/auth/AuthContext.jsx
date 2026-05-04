import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as authApi from '../api/authApi.js';
import { onSessionExpired, setAccessToken } from '../api/client.js';

const AuthContext = createContext(null);
const DEFAULT_IDLE_TIMEOUT_MINUTES = 5;
const ACTIVITY_EVENTS = ['click', 'keydown', 'mousedown', 'mousemove', 'scroll', 'touchstart'];
const ACTIVITY_RECORD_INTERVAL_MS = 5000;
const LAST_ACTIVITY_KEY = 'ae:lastActivityAt';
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

function getIdleTimeoutMs(sessionSettings = {}) {
  const timeoutMinutes = sessionSettings.sessionTimeoutMinutes ?? DEFAULT_IDLE_TIMEOUT_MINUTES;
  return Math.max(timeoutMinutes, DEFAULT_IDLE_TIMEOUT_MINUTES) * 60 * 1000;
}

export function AuthProvider({ children }) {
  const idleTimeoutId = useRef(null);
  const [session, setSession] = useState({
    loading: true,
    authenticated: false,
    user: null,
    navigation: [],
    message: ''
  });

  const loadCurrentUser = useCallback(async ({ expiredSession = false } = {}) => {
    setSession((current) => ({ ...current, loading: true }));

    try {
      const nextSession = await authApi.getCurrentUser();

      if (nextSession.authenticated && nextSession.session?.autoSignOutEnabled) {
        const lastActivityAt = getLastActivityAt();

        if (lastActivityAt && Date.now() - lastActivityAt >= getIdleTimeoutMs(nextSession.session)) {
          await authApi.logout();
          clearLastActivity();
          setSession({
            loading: false,
            authenticated: false,
            user: null,
            navigation: [],
            message: 'Your session has expired. Please log in again.'
          });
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
      setSession({
        loading: false,
        authenticated: false,
        user: null,
        navigation: [],
        message:
          error.response?.status === 401
            ? 'Your session has expired. Please log in again.'
            : ''
      });
    }
  }, []);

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

    function expireIdleSession() {
      setAccessToken('');
      authApi.logout().finally(() => {
        clearLastActivity();
        setSession({
          loading: false,
          authenticated: false,
          user: null,
          navigation: [],
          message: 'Your session has expired. Please log in again.'
        });
      });
    }

    function resetIdleTimer() {
      recordActivity();
      window.clearTimeout(idleTimeoutId.current);
      idleTimeoutId.current = window.setTimeout(expireIdleSession, timeoutMs);
    }

    resetIdleTimer();
    ACTIVITY_EVENTS.forEach((eventName) => {
      window.addEventListener(eventName, resetIdleTimer, { passive: true });
    });

    return () => {
      window.clearTimeout(idleTimeoutId.current);
      ACTIVITY_EVENTS.forEach((eventName) => {
        window.removeEventListener(eventName, resetIdleTimer);
      });
    };
  }, [
    session.accessToken,
    session.authenticated,
    session.session?.autoSignOutEnabled,
    session.session?.sessionTimeoutMinutes
  ]);

  useEffect(() => {
    onSessionExpired((message) => {
      setSession({
        loading: false,
        authenticated: false,
        user: null,
        navigation: [],
        message
      });
    });

    return () => onSessionExpired(null);
  }, []);

  const signIn = useCallback(async (credentials) => {
    const nextSession = await authApi.login(credentials);
    recordActivity({ force: true });
    setSession({ ...nextSession, loading: false, message: '' });
    return nextSession;
  }, []);

  const signOut = useCallback(async () => {
    await authApi.logout();
    clearLastActivity();
    setSession({
      loading: false,
      authenticated: false,
      user: null,
      navigation: [],
      message: ''
    });
  }, []);

  const changePassword = useCallback(async (payload) => {
    const nextSession = await authApi.changePassword(payload);
    setSession({ ...nextSession, loading: false, message: '' });
    return nextSession;
  }, []);

  const value = useMemo(
    () => ({
      ...session,
      changePassword,
      signIn,
      signOut,
      reloadCurrentUser: loadCurrentUser
    }),
    [changePassword, loadCurrentUser, session, signIn, signOut]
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
