import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { apiRequest } from '../services/api';
import type { ThemeMode, UserPreferences } from '../types/aura';
import { useAuth } from './AuthContext';

export const PREFERENCES_STORAGE_KEY = 'aura:preferences:v1';

export const DEFAULT_PREFERENCES: UserPreferences = {
  fontSize: 'medium',
  contrastMode: 'normal',
  themeMode: 'light',
  reducedMotion: false,
  lineSpacing: 'normal',
  letterSpacing: 'normal',
  paragraphSpacing: 'normal',
  simplifiedLanguage: false,
  captionsEnabled: false,
  screenReaderOptimized: false,
  keyboardNavigation: false,
  enhancedFocus: false,
  hideFromRanking: false,
  updatedAt: new Date(0).toISOString(),
};

export type PreferencesPatch = Partial<Omit<UserPreferences, 'updatedAt'>>;

interface StoredPreferencesPayload {
  preferences: UserPreferences;
  visitorCustomized: boolean;
}

interface PreferencesContextValue {
  preferences: UserPreferences;
  loading: boolean;
  isPersistedOnAccount: boolean;
  panelOpen: boolean;
  openPanel: () => void;
  closePanel: () => void;
  togglePanel: () => void;
  updatePreferences: (patch: PreferencesPatch) => Promise<UserPreferences>;
  resetPreferences: () => Promise<UserPreferences>;
  reloadPreferences: () => Promise<void>;
  announcement: string;
  announce: (text: string) => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

const VALID_THEME_MODES = new Set<ThemeMode>([
  'light',
  'dark',
  'high_contrast_light',
  'high_contrast_dark',
]);

export function resolveThemeAndContrast(
  current: Pick<UserPreferences, 'themeMode' | 'contrastMode'>,
  patch: Pick<PreferencesPatch, 'themeMode' | 'contrastMode'>
): { themeMode: ThemeMode; contrastMode: 'normal' | 'high' } {
  if (patch.themeMode !== undefined && VALID_THEME_MODES.has(patch.themeMode)) {
    const contrastMode =
      patch.themeMode === 'high_contrast_light' || patch.themeMode === 'high_contrast_dark'
        ? 'high'
        : 'normal';
    return { themeMode: patch.themeMode, contrastMode };
  }

  if (patch.contrastMode !== undefined) {
    if (patch.contrastMode === 'high') {
      const themeMode =
        current.themeMode === 'high_contrast_light' ? 'high_contrast_light' : 'high_contrast_dark';
      return { themeMode, contrastMode: 'high' };
    }
    const themeMode = current.themeMode === 'dark' ? 'dark' : 'light';
    return { themeMode, contrastMode: 'normal' };
  }

  return { themeMode: current.themeMode, contrastMode: current.contrastMode };
}

export function normalizePreferences(
  raw: Partial<UserPreferences> | null | undefined,
  systemReducedMotion = false
): UserPreferences {
  const baseTheme: ThemeMode =
    raw?.themeMode && VALID_THEME_MODES.has(raw.themeMode)
      ? raw.themeMode
      : raw?.contrastMode === 'high'
        ? 'high_contrast_dark'
        : 'light';

  const contrastMode: 'normal' | 'high' =
    baseTheme === 'high_contrast_light' || baseTheme === 'high_contrast_dark' ? 'high' : 'normal';

  return {
    fontSize: raw?.fontSize ?? DEFAULT_PREFERENCES.fontSize,
    contrastMode,
    themeMode: baseTheme,
    reducedMotion:
      typeof raw?.reducedMotion === 'boolean' ? raw.reducedMotion : systemReducedMotion,
    lineSpacing: raw?.lineSpacing ?? DEFAULT_PREFERENCES.lineSpacing,
    letterSpacing: raw?.letterSpacing ?? DEFAULT_PREFERENCES.letterSpacing,
    paragraphSpacing: raw?.paragraphSpacing ?? DEFAULT_PREFERENCES.paragraphSpacing,
    simplifiedLanguage: Boolean(raw?.simplifiedLanguage),
    captionsEnabled: Boolean(raw?.captionsEnabled),
    screenReaderOptimized: Boolean(raw?.screenReaderOptimized),
    keyboardNavigation: Boolean(raw?.keyboardNavigation),
    enhancedFocus: Boolean(raw?.enhancedFocus),
    hideFromRanking: Boolean(raw?.hideFromRanking),
    updatedAt: raw?.updatedAt ?? new Date().toISOString(),
  };
}

export function isCustomizedPreferences(prefs: UserPreferences): boolean {
  return (
    prefs.fontSize !== DEFAULT_PREFERENCES.fontSize ||
    prefs.contrastMode !== DEFAULT_PREFERENCES.contrastMode ||
    prefs.themeMode !== DEFAULT_PREFERENCES.themeMode ||
    prefs.reducedMotion !== DEFAULT_PREFERENCES.reducedMotion ||
    prefs.lineSpacing !== DEFAULT_PREFERENCES.lineSpacing ||
    prefs.letterSpacing !== DEFAULT_PREFERENCES.letterSpacing ||
    prefs.paragraphSpacing !== DEFAULT_PREFERENCES.paragraphSpacing ||
    prefs.simplifiedLanguage !== DEFAULT_PREFERENCES.simplifiedLanguage ||
    prefs.captionsEnabled !== DEFAULT_PREFERENCES.captionsEnabled ||
    prefs.screenReaderOptimized !== DEFAULT_PREFERENCES.screenReaderOptimized ||
    prefs.keyboardNavigation !== DEFAULT_PREFERENCES.keyboardNavigation ||
    prefs.enhancedFocus !== DEFAULT_PREFERENCES.enhancedFocus
  );
}

function readStoredPreferences(): StoredPreferencesPayload | null {
  try {
    const raw = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredPreferencesPayload> & Partial<UserPreferences>;
    const rawPrefs = parsed.preferences ?? parsed;
    const systemReducedMotion = Boolean(
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    );
    return {
      preferences: normalizePreferences(rawPrefs, systemReducedMotion),
      visitorCustomized: Boolean(parsed.visitorCustomized),
    };
  } catch {
    return null;
  }
}

function writeStoredPreferences(preferences: UserPreferences, visitorCustomized: boolean): void {
  try {
    const payload: StoredPreferencesPayload = { preferences, visitorCustomized };
    window.localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private mode restrictions gracefully
  }
}

export function applyPreferencesToDom(prefs: UserPreferences): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-aura-theme', prefs.themeMode);
  root.setAttribute('data-aura-font-size', prefs.fontSize);
  root.setAttribute('data-aura-contrast', prefs.contrastMode);
  root.setAttribute('data-aura-reduced-motion', String(prefs.reducedMotion));
  root.setAttribute('data-aura-line-spacing', prefs.lineSpacing);
  root.setAttribute('data-aura-letter-spacing', prefs.letterSpacing);
  root.setAttribute('data-aura-paragraph-spacing', prefs.paragraphSpacing);
  root.setAttribute('data-aura-keyboard-nav', String(prefs.keyboardNavigation));
  root.setAttribute('data-aura-enhanced-focus', String(prefs.enhancedFocus));
  root.setAttribute('data-aura-simplified-language', String(prefs.simplifiedLanguage));
  root.setAttribute('data-aura-screen-reader', String(prefs.screenReaderOptimized));
}

function toSyncPatch(prefs: UserPreferences): PreferencesPatch {
  return {
    fontSize: prefs.fontSize,
    contrastMode: prefs.contrastMode,
    themeMode: prefs.themeMode,
    reducedMotion: prefs.reducedMotion,
    lineSpacing: prefs.lineSpacing,
    letterSpacing: prefs.letterSpacing,
    paragraphSpacing: prefs.paragraphSpacing,
    simplifiedLanguage: prefs.simplifiedLanguage,
    captionsEnabled: prefs.captionsEnabled,
    screenReaderOptimized: prefs.screenReaderOptimized,
    keyboardNavigation: prefs.keyboardNavigation,
    enhancedFocus: prefs.enhancedFocus,
  };
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [preferences, setPreferences] = useState<UserPreferences>(() => {
    const stored = readStoredPreferences();
    if (stored) {
      return stored.preferences;
    }
    const reducedMotionSystem = Boolean(
      typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    );
    return normalizePreferences(undefined, reducedMotionSystem);
  });
  const [loading, setLoading] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const visitorCustomizedRef = useRef<boolean>(readStoredPreferences()?.visitorCustomized ?? false);
  const announceTimerRef = useRef<number | null>(null);

  const announce = useCallback((text: string) => {
    if (announceTimerRef.current !== null) {
      window.clearTimeout(announceTimerRef.current);
    }
    setAnnouncement('');
    announceTimerRef.current = window.setTimeout(() => setAnnouncement(text), 40);
  }, []);

  useEffect(() => {
    return () => {
      if (announceTimerRef.current !== null) {
        window.clearTimeout(announceTimerRef.current);
      }
    };
  }, []);

  const openPanel = useCallback(() => setPanelOpen(true), []);
  const closePanel = useCallback(() => setPanelOpen(false), []);
  const togglePanel = useCallback(() => setPanelOpen((prev) => !prev), []);

  const reloadPreferences = useCallback(async () => {
    if (!user) {
      const stored = readStoredPreferences();
      const systemReducedMotion = Boolean(
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      );
      const next = stored
        ? stored.preferences
        : normalizePreferences(undefined, systemReducedMotion);
      visitorCustomizedRef.current = stored?.visitorCustomized ?? false;
      setPreferences(next);
      applyPreferencesToDom(next);
      return;
    }

    setLoading(true);
    try {
      const data = await apiRequest<{ preferences: UserPreferences }>('/users/me/preferences');
      const backendPrefs = normalizePreferences(data.preferences);
      const stored = readStoredPreferences();

      // Se a conta ainda está no padrão e a visitante personalizou antes de entrar/cadastrar,
      // sincroniza as escolhas locais sem sobrescrever contas já personalizadas.
      if (
        !isCustomizedPreferences(backendPrefs) &&
        stored?.visitorCustomized &&
        isCustomizedPreferences(stored.preferences)
      ) {
        const synced = await apiRequest<{ preferences: UserPreferences }>('/users/me/preferences', {
          method: 'PATCH',
          body: JSON.stringify(toSyncPatch(stored.preferences)),
        });
        const normalizedSynced = normalizePreferences(synced.preferences);
        visitorCustomizedRef.current = false;
        setPreferences(normalizedSynced);
        applyPreferencesToDom(normalizedSynced);
        writeStoredPreferences(normalizedSynced, false);
        return;
      }

      visitorCustomizedRef.current = false;
      setPreferences(backendPrefs);
      applyPreferencesToDom(backendPrefs);
      writeStoredPreferences(backendPrefs, false);
    } catch {
      // Em falha temporária da API, preserva as preferências locais/padrão sem quebrar a interface
      const stored = readStoredPreferences();
      if (stored) {
        setPreferences(stored.preferences);
        applyPreferencesToDom(stored.preferences);
      }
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

  useEffect(() => {
    if (user || visitorCustomizedRef.current || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event: MediaQueryListEvent) => {
      setPreferences((prev) => {
        const next = { ...prev, reducedMotion: event.matches };
        applyPreferencesToDom(next);
        return next;
      });
    };
    media.addEventListener?.('change', handleChange);
    return () => {
      media.removeEventListener?.('change', handleChange);
    };
  }, [user]);

  const updatePreferences = useCallback(
    async (patch: PreferencesPatch) => {
      const resolvedTheme = resolveThemeAndContrast(preferences, patch);
      const optimistic = normalizePreferences({
        ...preferences,
        ...patch,
        ...resolvedTheme,
        updatedAt: new Date().toISOString(),
      });

      setPreferences(optimistic);
      applyPreferencesToDom(optimistic);

      if (!user) {
        visitorCustomizedRef.current = true;
        writeStoredPreferences(optimistic, true);
        announce('Preferências de aparência e acessibilidade aplicadas neste navegador.');
        return optimistic;
      }

      const payload: PreferencesPatch = {
        ...patch,
        ...(patch.themeMode !== undefined || patch.contrastMode !== undefined
          ? resolvedTheme
          : {}),
      };

      const data = await apiRequest<{ preferences: UserPreferences }>('/users/me/preferences', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      const synced = normalizePreferences(data.preferences);
      visitorCustomizedRef.current = false;
      setPreferences(synced);
      applyPreferencesToDom(synced);
      writeStoredPreferences(synced, false);
      announce('Preferências da AURA Inclusive atualizadas.');
      return synced;
    },
    [announce, preferences, user]
  );

  const resetPreferences = useCallback(async () => {
    const systemReducedMotion = Boolean(
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    );
    const localDefaults = normalizePreferences(
      {
        ...DEFAULT_PREFERENCES,
        hideFromRanking: preferences.hideFromRanking,
      },
      systemReducedMotion
    );

    if (!user) {
      visitorCustomizedRef.current = false;
      setPreferences(localDefaults);
      applyPreferencesToDom(localDefaults);
      writeStoredPreferences(localDefaults, false);
      announce('Configurações padrão restauradas.');
      return localDefaults;
    }

    setPreferences(localDefaults);
    applyPreferencesToDom(localDefaults);

    const data = await apiRequest<{ preferences: UserPreferences }>(
      '/users/me/preferences/reset',
      {
        method: 'POST',
      }
    );
    const synced = normalizePreferences(data.preferences);
    visitorCustomizedRef.current = false;
    setPreferences(synced);
    applyPreferencesToDom(synced);
    writeStoredPreferences(synced, false);
    announce('Configurações padrão restauradas e salvas na sua conta.');
    return synced;
  }, [announce, preferences.hideFromRanking, user]);

  return (
    <PreferencesContext.Provider
      value={{
        preferences,
        loading,
        isPersistedOnAccount: Boolean(user),
        panelOpen,
        openPanel,
        closePanel,
        togglePanel,
        updatePreferences,
        resetPreferences,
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
