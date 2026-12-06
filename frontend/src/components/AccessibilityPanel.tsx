import { useEffect, useRef, useState } from 'react';
import { Accessibility, Contrast, Moon, RotateCcw, SlidersHorizontal, Sun, X } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext';
import { ApiError } from '../services/api';
import { getThemeMeta, THEME_MODES } from '../styles/themePalette';
import type {
  FontSizeOption,
  LetterSpacingOption,
  LineSpacingOption,
  ParagraphSpacingOption,
  ThemeMode,
} from '../types/aura';

const FONT_SIZE_ORDER: readonly { value: FontSizeOption; label: string }[] = [
  { value: 'small', label: 'Pequena' },
  { value: 'medium', label: 'Padrão' },
  { value: 'large', label: 'Aumentada' },
  { value: 'extra_large', label: 'Grande' },
];

const LINE_SPACING_OPTIONS: readonly { value: LineSpacingOption; label: string }[] = [
  { value: 'normal', label: 'Padrão' },
  { value: 'relaxed', label: 'Confortável' },
  { value: 'expanded', label: 'Ampliado' },
];

const LETTER_SPACING_OPTIONS: readonly { value: LetterSpacingOption; label: string }[] = [
  { value: 'normal', label: 'Padrão' },
  { value: 'increased', label: 'Aumentado' },
];

const PARAGRAPH_SPACING_OPTIONS: readonly { value: ParagraphSpacingOption; label: string }[] = [
  { value: 'normal', label: 'Padrão' },
  { value: 'relaxed', label: 'Confortável' },
  { value: 'expanded', label: 'Ampliado' },
];

function renderThemeIcon(themeId: ThemeMode) {
  switch (themeId) {
    case 'light':
      return <Sun size={16} aria-hidden="true" />;
    case 'dark':
      return <Moon size={16} aria-hidden="true" />;
    case 'high_contrast_light':
    case 'high_contrast_dark':
      return <Contrast size={16} aria-hidden="true" />;
  }
}

export interface AccessibilityTriggerProps {
  variant?: 'header' | 'sidebar' | 'compact';
  className?: string;
}

export function AccessibilityTrigger({
  variant = 'header',
  className = '',
}: AccessibilityTriggerProps) {
  const { panelOpen, togglePanel, preferences } = usePreferences();
  const activeTheme = getThemeMeta(preferences.themeMode);

  const variantClass =
    variant === 'sidebar'
      ? 'btn-a11y-trigger--sidebar'
      : variant === 'header'
        ? 'btn-a11y-trigger--on-dark'
        : '';

  return (
    <button
      type="button"
      className={`btn btn-a11y-trigger ${variantClass} ${className}`.trim()}
      aria-haspopup="dialog"
      aria-expanded={panelOpen}
      aria-controls="aura-accessibility-panel"
      aria-label={`Aparência e Acessibilidade — ${activeTheme.label}`}
      onClick={togglePanel}
    >
      <Accessibility size={17} aria-hidden="true" />
      <span>{variant === 'compact' ? 'Acessibilidade' : 'Aparência e Acessibilidade'}</span>
    </button>
  );
}

export function AccessibilityPanel() {
  const {
    preferences,
    panelOpen,
    closePanel,
    updatePreferences,
    resetPreferences,
    isPersistedOnAccount,
  } = usePreferences();

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const drawerRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!panelOpen) {
      return;
    }

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closePanel();
        return;
      }

      if (event.key === 'Tab' && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [closePanel, panelOpen]);

  if (!panelOpen) {
    return null;
  }

  const runUpdate = async (patch: Parameters<typeof updatePreferences>[0]) => {
    setSaving(true);
    setError(null);
    try {
      await updatePreferences(patch);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao salvar preferência.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    setError(null);
    try {
      await resetPreferences();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao restaurar padrões.');
    } finally {
      setSaving(false);
    }
  };

  const fontIndex = FONT_SIZE_ORDER.findIndex((item) => item.value === preferences.fontSize);

  return (
    <div
      className="a11y-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          closePanel();
        }
      }}
    >
      <div
        id="aura-accessibility-panel"
        ref={drawerRef}
        className="a11y-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="aura-a11y-title"
      >
        <div className="a11y-drawer-header">
          <div className="stack" style={{ gap: '0.25rem' }}>
            <div className="row" style={{ gap: '0.5rem' }}>
              <SlidersHorizontal size={20} aria-hidden="true" />
              <h2 id="aura-a11y-title" style={{ margin: 0, fontSize: '1.15rem' }}>
                Aparência e Acessibilidade
              </h2>
            </div>
            <p className="muted" style={{ margin: 0, fontSize: '0.86rem' }}>
              Ajustes aplicados em tempo real em toda a AURA, sem alterar funcionalidades.
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="btn btn-outline"
            onClick={closePanel}
            aria-label="Fechar painel de aparência e acessibilidade"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="a11y-drawer-body">
          {error && (
            <div className="alert-box danger" role="alert">
              {error}
            </div>
          )}

          {/* Aparência (4 Temas) */}
          <section className="a11y-section" aria-labelledby="a11y-sec-theme">
            <h3 id="a11y-sec-theme" className="a11y-section-title">
              Aparência e contraste
            </h3>
            <div className="theme-grid" role="radiogroup" aria-labelledby="a11y-sec-theme">
              {THEME_MODES.map((theme) => {
                const selected = preferences.themeMode === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className="theme-option"
                    disabled={saving}
                    onClick={() => void runUpdate({ themeMode: theme.id })}
                  >
                    <div className="row" style={{ justifyContent: 'space-between', width: '100%' }}>
                      <span className="row" style={{ gap: '0.4rem', fontWeight: 700 }}>
                        {renderThemeIcon(theme.id)}
                        <span>{theme.label}</span>
                      </span>
                      <span className="theme-swatch-row" aria-hidden="true">
                        <span
                          className="theme-swatch-chip"
                          style={{ background: theme.colors.surfaceBg }}
                        />
                        <span
                          className="theme-swatch-chip"
                          style={{ background: theme.colors.primaryBg }}
                        />
                      </span>
                    </div>
                    <span className="muted" style={{ fontSize: '0.8rem' }}>
                      {theme.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Tipografia */}
          <section className="a11y-section" aria-labelledby="a11y-sec-typo">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <h3 id="a11y-sec-typo" className="a11y-section-title">
                Tipografia
              </h3>
              <div className="row" style={{ gap: '0.4rem' }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={saving || fontIndex <= 0}
                  aria-label="Diminuir tamanho do texto"
                  onClick={() => {
                    const next = FONT_SIZE_ORDER[Math.max(0, fontIndex - 1)];
                    if (next) void runUpdate({ fontSize: next.value });
                  }}
                >
                  A-
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={saving || fontIndex >= FONT_SIZE_ORDER.length - 1}
                  aria-label="Aumentar tamanho do texto"
                  onClick={() => {
                    const next =
                      FONT_SIZE_ORDER[Math.min(FONT_SIZE_ORDER.length - 1, fontIndex + 1)];
                    if (next) void runUpdate({ fontSize: next.value });
                  }}
                >
                  A+
                </button>
              </div>
            </div>
            <div className="segmented-options" role="group" aria-label="Tamanho da fonte">
              {FONT_SIZE_ORDER.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  className="segmented-btn"
                  aria-pressed={preferences.fontSize === item.value}
                  disabled={saving}
                  onClick={() => void runUpdate({ fontSize: item.value })}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </section>

          {/* Espaçamento */}
          <section className="a11y-section" aria-labelledby="a11y-sec-spacing">
            <h3 id="a11y-sec-spacing" className="a11y-section-title">
              Espaçamento
            </h3>

            <div className="field">
              <span style={{ fontSize: '0.86rem', fontWeight: 600 }}>Entre linhas</span>
              <div className="segmented-options" role="group" aria-label="Espaçamento entre linhas">
                {LINE_SPACING_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className="segmented-btn"
                    aria-pressed={preferences.lineSpacing === opt.value}
                    disabled={saving}
                    onClick={() => void runUpdate({ lineSpacing: opt.value })}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <span style={{ fontSize: '0.86rem', fontWeight: 600 }}>Entre letras</span>
              <div className="segmented-options" role="group" aria-label="Espaçamento entre letras">
                {LETTER_SPACING_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className="segmented-btn"
                    aria-pressed={preferences.letterSpacing === opt.value}
                    disabled={saving}
                    onClick={() => void runUpdate({ letterSpacing: opt.value })}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <span style={{ fontSize: '0.86rem', fontWeight: 600 }}>Entre parágrafos</span>
              <div
                className="segmented-options"
                role="group"
                aria-label="Espaçamento entre parágrafos"
              >
                {PARAGRAPH_SPACING_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className="segmented-btn"
                    aria-pressed={preferences.paragraphSpacing === opt.value}
                    disabled={saving}
                    onClick={() => void runUpdate({ paragraphSpacing: opt.value })}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Recursos de acessibilidade */}
          <section className="a11y-section" aria-labelledby="a11y-sec-features">
            <h3 id="a11y-sec-features" className="a11y-section-title">
              Recursos de acessibilidade
            </h3>

            {[
              {
                key: 'reducedMotion' as const,
                label: 'Redução de animações',
                help: 'Desativa transições e movimentos contínuos em toda a plataforma.',
              },
              {
                key: 'simplifiedLanguage' as const,
                label: 'Linguagem simplificada',
                help: 'Prioriza textos mais curtos e diretos na Mentoria AURA.',
              },
              {
                key: 'captionsEnabled' as const,
                label: 'Legendas e transcrições',
                help: 'Ativa suporte preferencial a legendas e transcrições em mídia.',
              },
              {
                key: 'keyboardNavigation' as const,
                label: 'Navegação por teclado',
                help: 'Otimiza controles e atalhos para uso completo via Tab e Enter.',
              },
              {
                key: 'enhancedFocus' as const,
                label: 'Destaque reforçado de foco',
                help: 'Exibe anel de foco amplo e contrastado no elemento selecionado.',
              },
              {
                key: 'screenReaderOptimized' as const,
                label: 'Compatível com leitor de tela',
                help: 'Reforça anúncios em regiões vivas e leitura estruturada.',
              },
            ].map((item) => (
              <label key={item.key} className="a11y-toggle-row">
                <span style={{ flex: 1 }}>
                  <strong style={{ display: 'block', fontSize: '0.92rem' }}>{item.label}</strong>
                  <span className="muted" style={{ fontSize: '0.82rem' }}>
                    {item.help}
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={Boolean(preferences[item.key])}
                  disabled={saving}
                  onChange={(event) => void runUpdate({ [item.key]: event.target.checked })}
                />
              </label>
            ))}
          </section>
        </div>

        <div className="a11y-drawer-footer">
          <span className="pill-badge info">
            {isPersistedOnAccount ? 'Salvo na sua conta AURA' : 'Salvo neste navegador'}
          </span>
          <button
            type="button"
            className="btn btn-outline"
            disabled={saving}
            onClick={() => void handleReset()}
          >
            <RotateCcw size={16} aria-hidden="true" />
            <span>Restaurar padrões</span>
          </button>
        </div>
      </div>
    </div>
  );
}
