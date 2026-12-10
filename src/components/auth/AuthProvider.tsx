"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  clearSession,
  getAccessToken,
  getStoredUser,
  saveSession,
} from "@/lib/auth-role-storage";
import { authService } from "@/services/auth.service";
import { TERMS_REQUIRED_EVENT } from "@/services/api";
import { User } from "@/services/users.service";

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  logout: () => void;
  acceptTerms: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getAccessToken();
    const userStored = getStoredUser();

    if (!token) {
      clearSession();
      setLoading(false);
      return;
    }

    if (userStored) {
      setUser(userStored);
    }

    // Confirma com o servidor que o token ainda é válido e busca dados.
    authService
      .me()
      .then((freshUser) => {
        setUser(freshUser);
        saveSession(token, freshUser);
      })
      .catch(() => {
        clearSession();
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    function handleTermsRequired() {
      setUser((current) =>
        current ? { ...current, requiresTermsAcceptance: true } : current,
      );
    }
    window.addEventListener(TERMS_REQUIRED_EVENT, handleTermsRequired);
    return () =>
      window.removeEventListener(TERMS_REQUIRED_EVENT, handleTermsRequired);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      async login(email, password) {
        const session = await authService.login(email, password);
        saveSession(session.accessToken, session.user, session.refreshToken);
        setUser(session.user);
        return session.user;
      },
      logout() {
        clearSession();
        setUser(null);
      },
      async acceptTerms() {
        const result = await authService.acceptTerms();
        if (!user) return;

        const updated: User = {
          ...user,
          termsAcceptedAt: result.termsAcceptedAt,
          termsVersion: result.termsVersion,
          requiresTermsAcceptance: false,
        };
        const token = getAccessToken();
        if (token) saveSession(token, updated);
        setUser(updated);
      },
    }),
    [user, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth precisa estar dentro de AuthProvider");
  }
  return context;
}