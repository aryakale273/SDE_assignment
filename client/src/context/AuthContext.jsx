import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/index.js';
import { setUnauthorizedHandler, tokenStore } from '../api/http.js';

const AuthContext = createContext(null);

/**
 * Holds the signed-in user and a status: 'checking' | 'signed-in' | 'signed-out' | 'unreachable'.
 * The JWT lives in localStorage so a refresh keeps you signed in;
 * on load we call /auth/me to check the token is still valid.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(tokenStore.get() ? 'checking' : 'signed-out');

  const signOut = useCallback(() => {
    tokenStore.clear();
    setUser(null);
    setStatus('signed-out');
  }, []);

  // Checks a saved token with the server. Only a 401 means the session is over; if the
  // server can't be reached we keep the token and let the user retry.
  const checkSession = useCallback(() => {
    if (!tokenStore.get()) return;
    authApi
      .me()
      .then(({ user: me }) => {
        setUser(me);
        setStatus('signed-in');
      })
      .catch((err) => (err.status === 401 ? signOut() : setStatus('unreachable')));
  }, [signOut]);

  useEffect(() => {
    setUnauthorizedHandler(signOut);
    checkSession();
  }, [signOut, checkSession]);

  const handleAuth = useCallback(({ token, user: signedIn }) => {
    tokenStore.set(token);
    setUser(signedIn);
    setStatus('signed-in');
  }, []);

  const value = useMemo(
    () => ({
      user,
      status,
      signIn: async (credentials) => handleAuth(await authApi.login(credentials)),
      register: async (details) => handleAuth(await authApi.register(details)),
      signOut,
      retrySession: () => {
        setStatus('checking');
        checkSession();
      },
    }),
    [user, status, handleAuth, signOut, checkSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
