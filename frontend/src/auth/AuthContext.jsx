import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as authApi from '../api/authApi.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState({
    loading: true,
    authenticated: false,
    user: null,
    navigation: []
  });

  const loadCurrentUser = useCallback(async () => {
    setSession((current) => ({ ...current, loading: true }));

    try {
      const nextSession = await authApi.getCurrentUser();
      setSession({ ...nextSession, loading: false });
    } catch (_error) {
      setSession({
        loading: false,
        authenticated: false,
        user: null,
        navigation: []
      });
    }
  }, []);

  useEffect(() => {
    loadCurrentUser();
  }, [loadCurrentUser]);

  const signIn = useCallback(async (credentials) => {
    const nextSession = await authApi.login(credentials);
    setSession({ ...nextSession, loading: false });
    return nextSession;
  }, []);

  const signOut = useCallback(async () => {
    await authApi.logout();
    await loadCurrentUser();
  }, [loadCurrentUser]);

  const value = useMemo(
    () => ({
      ...session,
      signIn,
      signOut,
      reloadCurrentUser: loadCurrentUser
    }),
    [loadCurrentUser, session, signIn, signOut]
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
