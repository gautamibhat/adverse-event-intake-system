import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as authApi from '../api/authApi.js';
import { onSessionExpired, setAccessToken } from '../api/client.js';

const AuthContext = createContext(null);

function getTokenExpiryMs(token) {
  try {
    const [encodedPayload] = String(token || '').split('.');

    if (!encodedPayload) {
      return null;
    }

    const base64 = encodedPayload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const payload = JSON.parse(window.atob(padded));

    return payload.exp ? payload.exp * 1000 : null;
  } catch (_error) {
    return null;
  }
}

export function AuthProvider({ children }) {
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

    const expiresAt = getTokenExpiryMs(session.accessToken);

    if (!expiresAt) {
      return undefined;
    }

    const timeoutId = window.setTimeout(() => {
      setAccessToken('');
      loadCurrentUser({ expiredSession: true });
    }, Math.max(expiresAt - Date.now(), 0));

    return () => window.clearTimeout(timeoutId);
  }, [loadCurrentUser, session.accessToken, session.authenticated]);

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
    setSession({ ...nextSession, loading: false, message: '' });
    return nextSession;
  }, []);

  const signOut = useCallback(async () => {
    await authApi.logout();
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

export function useCurrentUser() {
  const { user, authenticated, loading, navigation } = useAuth();
  return { user, authenticated, loading, navigation };
}
