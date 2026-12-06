import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiRequest } from '../services/api';
import type { UserPreferences } from '../types/aura';
import { useAuth } from './AuthContext';

const DEFAULT_PREFS: UserPreferences = {
  fontSize: 'medium',
  contrastMode: 'normal',
  reducedMotion: false,
  lineSpacing: 'normal',
  letterSpacing: 'normal',
  simplifiedLanguage: false,
  captionsEnabled: false,
  screenReaderOptimized: false,
  keyboardNavigation: false,
  hideFromRanking: false,
  updatedAt: new Date().toISOString(),
};

interface PreferencesContextValue {
  preferences: UserPreferences;
  loading: boolean;
  updatePreferences: (patch: Partial<Omit<UserPreferences, 'updatedAt'>>) => Promise<UserPreferences>;
  reloadPreferences: () => Promise<void>;
  announcement: string;
  announce: (text: string) => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

function applyPreferencesToDom(prefs: UserPreferences): void {
  const root = document.documentElement;
  root.setAttribute('data-aura-font-size', prefs.fontSize);
  root.setAttribute('data-aura-contrast', prefs.contrastMode);
  root.setAttribute('data-aura-reduced-motion', String(prefs.reducedMotion));
  root.setAttribute('data-aura-line-spacing', prefs.lineSpacing);
  root.setAttribute('data-aura-letter-spacing', prefs.letterSpacing);
  root.setAttribute('data-aura-keyboard-nav', String(prefs.keyboardNavigation));
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFS);
  const [loading, setLoading] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  const announce = useCallback((text: string) => {
    setAnnouncement('');
    window.setTimeout(() => setAnnouncement(text), 40);
  }, []);

  const reloadPreferences = useCallback(async () => {
    if (!user) {
      const reducedMotionSystem = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const fallback = { ...DEFAULT_PREFS, reducedMotion: Boolean(reducedMotionSystem) };
      setPreferences(fallback);
      applyPreferencesToDom(fallback);
      return;
    }

    setLoading(true);
    try {
      const data = await apiRequest<{ preferences: UserPreferences }>('/users/me/preferences');
      setPreferences(data.preferences);
      applyPreferencesToDom(data.preferences);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void reloadPreferences();
  }, [reloadPreferences]);

  useEffect(() => {
    applyPreferencesToDom(preferences);
  }, [preferences]);

  const updatePreferences = useCallback(
    async (patch: Partial<Omit<UserPreferences, 'updatedAt'>>) => {
      if (!user) {
        const next: UserPreferences = {
          ...preferences,
          ...patch,
          updatedAt: new Date().toISOString(),
        };
        setPreferences(next);
        applyPreferencesToDom(next);
        announce('Preferências de acessibilidade aplicadas nesta sessão.');
        return next;
      }

      const data = await apiRequest<{ preferences: UserPreferences }>('/users/me/preferences', {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      setPreferences(data.preferences);
      applyPreferencesToDom(data.preferences);
      announce('Preferências da AURA Inclusive atualizadas.');
      return data.preferences;
    },
    [announce, preferences, user]
  );

  return (
    <PreferencesContext.Provider
      value={{
        preferences,
        loading,
        updatePreferences,
        reloadPreferences,
        announcement,
        announce,
      }}
    >
      {children}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error('usePreferences deve ser utilizado dentro de PreferencesProvider.');
  }
  return ctx;
}
