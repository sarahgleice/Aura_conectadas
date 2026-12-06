import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { ApiError, apiRequest } from '../services/api';
import type { PublicUser } from '../types/aura';

interface AuthContextValue {
  user: PublicUser | null;
  loading: boolean;
  login: (avatarName: string, password: string) => Promise<void>;
  register: (
    avatarName: string,
    password: string
  ) => Promise<{ user: PublicUser; recoveryKey: string; message: string }>;
  finalizeRegistration: (user: PublicUser) => void;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateLocalUser: (user: PublicUser) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiRequest<{ user: PublicUser }>('/auth/me');
      setUser(data.user);
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 401) {
        setUser(null);
      } else {
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (avatarName: string, password: string) => {
    const data = await apiRequest<{ user: PublicUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ avatarName, password }),
    });
    setUser(data.user);
  }, []);

  const register = useCallback(async (avatarName: string, password: string) => {
    return apiRequest<{ user: PublicUser; recoveryKey: string; message: string }>(
      '/auth/register',
      {
        method: 'POST',
        body: JSON.stringify({ avatarName, password }),
      }
    );
  }, []);

  const finalizeRegistration = useCallback((registeredUser: PublicUser) => {
    setUser(registeredUser);
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
    }
  }, []);

  const updateLocalUser = useCallback((updatedUser: PublicUser) => {
    setUser(updatedUser);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        finalizeRegistration,
        logout,
        refreshUser,
        updateLocalUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser utilizado dentro de AuthProvider.');
  }
  return ctx;
}
