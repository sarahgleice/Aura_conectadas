import { useState } from 'react';
import { Accessibility, Contrast, Moon, RotateCcw, Sun } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext';
import { ApiError } from '../services/api';
import { THEME_MODES } from '../styles/themePalette';
import type { FontSizeOption, ThemeMode, UserPreferences } from '../types/aura';

const FONT_SIZE_STEPS: readonly { value: FontSizeOption; label: string }[] = [
  { value: 'small', label: 'Pequena' },
  { value: 'medium', label: 'Padrão' },
  { value: 'large', label: 'Aumentada' },
  { value: 'extra_large', label: 'Grande' },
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

export function PreferencesPage() {
  const { preferences, updatePreferences, resetPreferences, loading } = usePreferences();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const applyPatch = async (patch: Partial<Omit<UserPreferences, 'updatedAt'>>) => {
    setSaving(true);
    setError(null);
    setSavedNotice(null);
    try {
      await updatePreferences(patch);
      setSavedNotice('Preferência salva e aplicada em toda a plataforma.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao atualizar preferências.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    setError(null);
    setSavedNotice(null);
    try {
      await resetPreferences();
      setSavedNotice('Configurações padrão restauradas e aplicadas em toda a plataforma.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao restaurar preferências.');
    } finally {
      setSaving(false);
    }
  };

  const fontIndex = FONT_SIZE_STEPS.findIndex((item) => item.value === preferences.fontSize);

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div className="page-header">
        <div>
          <div className="row">
            <Accessibility size={24} aria-hidden="true" />
            <h1 className="page-title">Preferências e AURA Inclusive</h1>
          </div>
          <p className="page-subtitle">
            Personalize aparência, contraste, tipografia, espaçamento, movimento, linguagem e
            navegação. Todas as opções são independentes e nunca classificam você nem inferem
            condições pessoais.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-outline"
          disabled={saving || loading}
          onClick={() => void handleReset()}
        >
          <RotateCcw size={16} aria-hidden="true" />
          <span>Restaurar padrões</span>
        </button>
      </div>

      {error && (
        <div className="alert-box danger" role="alert">
          {error}
        </div>
      )}
      {savedNotice && (
        <div className="alert-box success" role="status">
          {savedNotice}
        </div>
      )}

      <section className="card stack" aria-labelledby="pref-theme-heading">
        <h2 id="pref-theme-heading" style={{ margin: 0, fontSize: '1.15rem' }}>
          Tema e Contraste Global
        </h2>
        <div className="theme-grid" role="radiogroup" aria-labelledby="pref-theme-heading">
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
                onClick={() => void applyPatch({ themeMode: theme.id })}
              >
                <div className="row" style={{ justifyContent: 'space-between', width: '100%' }}>
                  <span className="row" style={{ gap: '0.45rem', fontWeight: 700 }}>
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
                <span className="muted" style={{ fontSize: '0.84rem' }}>
                  {theme.description}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-2">
        <section className="card stack">
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Tipografia e Espaçamento</h2>

          <div className="field">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <label htmlFor="pref-font-size">Tamanho da fonte</label>
              <div className="row" style={{ gap: '0.4rem' }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={saving || fontIndex <= 0}
                  aria-label="Diminuir tamanho da fonte"
                  onClick={() => {
                    const prev = FONT_SIZE_STEPS[Math.max(0, fontIndex - 1)];
                    if (prev) void applyPatch({ fontSize: prev.value });
                  }}
                >
                  A-
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={saving || fontIndex >= FONT_SIZE_STEPS.length - 1}
                  aria-label="Aumentar tamanho da fonte"
                  onClick={() => {
                    const next =
                      FONT_SIZE_STEPS[Math.min(FONT_SIZE_STEPS.length - 1, fontIndex + 1)];
                    if (next) void applyPatch({ fontSize: next.value });
                  }}
                >
                  A+
                </button>
              </div>
            </div>
            <select
              id="pref-font-size"
              className="select"
              value={preferences.fontSize}
              disabled={saving}
              onChange={(e) =>
                void applyPatch({
                  fontSize: e.target.value as UserPreferences['fontSize'],
                })
              }
            >
              <option value="small">Pequena (90%)</option>
              <option value="medium">Padrão (100%)</option>
              <option value="large">Aumentada (115%)</option>
              <option value="extra_large">Grande (130%)</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="pref-line-spacing">Espaçamento entre linhas</label>
            <select
              id="pref-line-spacing"
              className="select"
              value={preferences.lineSpacing}
              disabled={saving}
              onChange={(e) =>
                void applyPatch({
                  lineSpacing: e.target.value as UserPreferences['lineSpacing'],
                })
              }
            >
              <option value="normal">Padrão</option>
              <option value="relaxed">Confortável (Relaxado)</option>
              <option value="expanded">Ampliado (Expandido)</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="pref-letter-spacing">Espaçamento entre letras</label>
            <select
              id="pref-letter-spacing"
              className="select"
              value={preferences.letterSpacing}
              disabled={saving}
              onChange={(e) =>
                void applyPatch({
                  letterSpacing: e.target.value as UserPreferences['letterSpacing'],
                })
              }
            >
              <option value="normal">Padrão</option>
              <option value="increased">Aumentado</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="pref-paragraph-spacing">Espaçamento entre parágrafos</label>
            <select
              id="pref-paragraph-spacing"
              className="select"
              value={preferences.paragraphSpacing}
              disabled={saving}
              onChange={(e) =>
                void applyPatch({
                  paragraphSpacing: e.target.value as UserPreferences['paragraphSpacing'],
                })
              }
            >
              <option value="normal">Padrão</option>
              <option value="relaxed">Confortável</option>
              <option value="expanded">Ampliado</option>
            </select>
          </div>
        </section>

        <section className="card stack">
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
            Interação, Linguagem e Tecnologias Assistivas
          </h2>

          {[
            {
              key: 'reducedMotion' as const,
              label: 'Reduzir animações e movimentos',
              help: 'Desativa transições visuais intensas em toda a interface.',
            },
            {
              key: 'simplifiedLanguage' as const,
              label: 'Linguagem simplificada',
              help: 'Prioriza respostas e textos mais curtos e diretos na Mentoria AURA.',
            },
            {
              key: 'captionsEnabled' as const,
              label: 'Legendas e transcrições ativadas',
              help: 'Preferência salva para players e conteúdos audiovisuais.',
            },
            {
              key: 'screenReaderOptimized' as const,
              label: 'Otimizado para leitor de tela',
              help: 'Reforça anúncios em regiões vivas e organização estrutural.',
            },
            {
              key: 'keyboardNavigation' as const,
              label: 'Melhorias para navegação por teclado',
              help: 'Otimiza atalhos e controles para uso contínuo via Tab e Enter.',
            },
            {
              key: 'enhancedFocus' as const,
              label: 'Destaque reforçado de foco',
              help: 'Exibe contorno de foco amplo e de alta visibilidade ao navegar.',
            },
            {
              key: 'hideFromRanking' as const,
              label: 'Ocultar meu avatar do Ranking público',
              help: 'Preserva seus pontos e medalhas mantendo seu avatar privado.',
            },
          ].map((item) => (
            <label
              key={item.key}
              className="alert-box row"
              style={{ justifyContent: 'space-between', cursor: 'pointer' }}
            >
              <div style={{ flex: 1 }}>
                <strong>{item.label}</strong>
                <div className="muted" style={{ fontSize: '0.85rem' }}>
                  {item.help}
                </div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(preferences[item.key])}
                disabled={saving}
                onChange={(e) => void applyPatch({ [item.key]: e.target.checked })}
              />
            </label>
          ))}
        </section>
      </div>
    </div>
  );
}
