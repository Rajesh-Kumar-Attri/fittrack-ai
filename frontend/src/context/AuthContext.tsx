import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi, profileApi } from '../api/services';
import { clearStoredTokens, getStoredToken, setStoredTokens } from '../api/client';
import type { AuthUser, UserProfile } from '../types';

interface AuthContextValue {
  user: AuthUser | null;
  profile: UserProfile | null;
  loading: boolean;
  isAuthenticated: boolean;
  needsOnboarding: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<UserProfile | null>;
  setProfileState: (profile: UserProfile) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setProfile(null);
      setLoading(false);
      return;
    }

    try {
      const [meUser, meProfile] = await Promise.all([authApi.me(), profileApi.getMe()]);
      setUser(meUser);
      setProfile(meProfile);
    } catch {
      clearStoredTokens();
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = useCallback(async (identifier: string, password: string) => {
    const res = await authApi.login(identifier, password);
    setStoredTokens(res.jwt, res.refreshToken);
    setUser(res.user);
    const meProfile = await profileApi.getMe();
    setProfile(meProfile);
  }, []);

  const register = useCallback(async (username: string, email: string, password: string) => {
    const res = await authApi.register(username, email, password);
    setStoredTokens(res.jwt, res.refreshToken);
    setUser(res.user);
    setProfile(null);
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout();
    clearStoredTokens();
    setUser(null);
    setProfile(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const meProfile = await profileApi.getMe();
    setProfile(meProfile);
    return meProfile;
  }, []);

  const setProfileState = useCallback((nextProfile: UserProfile) => {
    setProfile(nextProfile);
  }, []);

  const isAuthenticated = Boolean(user);
  const needsOnboarding = Boolean(user && (!profile || !profile.onboardingCompleted));

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isAuthenticated,
        needsOnboarding,
        login,
        register,
        logout,
        refreshProfile,
        setProfileState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
