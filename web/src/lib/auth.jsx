import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, isSessionKey, listenToSession, publicApi, readSession, saveSession } from './api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);
  // After "Log out" the next user must not land on this user's last page.
  const [hasLoggedOut, setHasLoggedOut] = useState(false);

  useEffect(() => {
    listenToSession(setSession);
    // Logging in or out in another tab applies here too.
    const onStorage = (event) => { if (isSessionKey(event.key)) setSession(readSession()); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const login = useCallback(async (email, password) => {
    const next = await publicApi('/api/auth/login', { email, password });
    setHasLoggedOut(false);
    saveSession(next);
    return next.user;
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = readSession()?.refreshToken;
    // The user leaves even when the server cannot be reached.
    await api('/api/auth/logout', { method: 'POST', body: { refreshToken } }).catch(() => {});
    setHasLoggedOut(true);
    saveSession(null);
  }, []);

  // Merges changes such as { user } or new tokens into the stored session.
  const updateSession = useCallback((changes) => saveSession({ ...readSession(), ...changes }), []);

  const value = useMemo(() => ({
    user: session?.user ?? null, isAdmin: session?.user?.role === 'ADMIN', hasLoggedOut, login, logout, updateSession,
  }), [session, hasLoggedOut, login, logout, updateSession]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
