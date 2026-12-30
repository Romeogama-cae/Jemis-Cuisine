'use client';

import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { PublicStaffUser } from '@/lib/types';

interface AuthContextValue {
  user: PublicStaffUser | null;
  token: string | null;
  setSession: (token: string, user: PublicStaffUser) => void;
  clearSession: () => Promise<void>;
  authFetch: (input: string, init?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Stocke le jeton de session exclusivement en mémoire React (jamais dans localStorage/sessionStorage).
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<PublicStaffUser | null>(null);

  const setSession = useCallback((nextToken: string, nextUser: PublicStaffUser) => {
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const clearSession = useCallback(async () => {
    if (token) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Ignorer si hors ligne
      }
    }
    setToken(null);
    setUser(null);
  }, [token]);

  const authFetch = useCallback(
    async (input: string, init: RequestInit = {}) => {
      const headers = new Headers(init.headers);
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      if (init.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      const res = await fetch(input, { cache: init.cache ?? 'no-store', ...init, headers });
      if (res.status === 401 && token) {
        setToken(null);
        setUser(null);
      }
      return res;
    },
    [token]
  );

  const value = useMemo(
    () => ({ user, token, setSession, clearSession, authFetch }),
    [user, token, setSession, clearSession, authFetch]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans AuthProvider');
  return ctx;
}
