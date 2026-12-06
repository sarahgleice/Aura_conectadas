import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { ApiError, apiRequest } from '../services/api';
import type { PublicUser } from '../types/aura';

export type LoginTransitionPhase = 'idle' | 'entering' | 'covered' | 'revealing';

interface PendingLoginTransition {
  user: PublicUser;
  onNavigate?: () => void;
}

interface AuthContextValue {
  user: PublicUser | null;
  loading: boolean;
  login: (avatarName: string, password: string) => Promise<void>;
  authenticateCredentials: (avatarName: string, password: string) => Promise<PublicUser>;
  completeAuthenticatedLogin: (authenticatedUser: PublicUser) => void;
  loginTransitionPhase: LoginTransitionPhase;
  registerLoginTransitionHost: () => () => void;
  startLoginTransition: (authenticatedUser: PublicUser, onNavigate?: () => void) => void;
  markLoginTransitionCovered: () => void;
  markLoginTransitionRevealing: () => void;
  finishLoginTransition: () => void;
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
  const [loginTransitionPhase, setLoginTransitionPhase] = useState<LoginTransitionPhase>('idle');

  const hostCountRef = useRef(0);
  const pendingTransitionRef = useRef<PendingLoginTransition | null>(null);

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

  const authenticateCredentials = useCallback(async (avatarName: string, password: string) => {
    const data = await apiRequest<{ user: PublicUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ avatarName, password }),
    });
    return data.user;
  }, []);

  const completeAuthenticatedLogin = useCallback((authenticatedUser: PublicUser) => {
    setUser(authenticatedUser);
  }, []);

  const login = useCallback(
    async (avatarName: string, password: string) => {
      const authenticatedUser = await authenticateCredentials(avatarName, password);
      setUser(authenticatedUser);
    },
    [authenticateCredentials]
  );

  const registerLoginTransitionHost = useCallback(() => {
    hostCountRef.current += 1;
    return () => {
      hostCountRef.current = Math.max(0, hostCountRef.current - 1);
    };
  }, []);

  const startLoginTransition = useCallback(
    (authenticatedUser: PublicUser, onNavigate?: () => void) => {
      if (hostCountRef.current <= 0) {
        pendingTransitionRef.current = null;
        setUser(authenticatedUser);
        onNavigate?.();
        return;
      }
      pendingTransitionRef.current = { user: authenticatedUser, onNavigate };
      setLoginTransitionPhase('entering');
    },
    []
  );

  const markLoginTransitionCovered = useCallback(() => {
    const pending = pendingTransitionRef.current;
    pendingTransitionRef.current = null;
    setLoginTransitionPhase('covered');
    if (pending) {
      setUser(pending.user);
      pending.onNavigate?.();
    }
  }, []);

  const markLoginTransitionRevealing = useCallback(() => {
    setLoginTransitionPhase('revealing');
  }, []);

  const finishLoginTransition = useCallback(() => {
    pendingTransitionRef.current = null;
    setLoginTransitionPhase('idle');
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
      pendingTransitionRef.current = null;
      setLoginTransitionPhase('idle');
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
        authenticateCredentials,
        completeAuthenticatedLogin,
        loginTransitionPhase,
        registerLoginTransitionHost,
        startLoginTransition,
        markLoginTransitionCovered,
        markLoginTransitionRevealing,
        finishLoginTransition,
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
