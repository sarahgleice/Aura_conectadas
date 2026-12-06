import { useState } from 'react';
import { Accessibility, RotateCcw } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext';
import { ApiError } from '../services/api';
import type { UserPreferences } from '../types/aura';

export function PreferencesPage() {
  const { preferences, updatePreferences, loading } = usePreferences();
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

  const resetDefaults = async () => {
    await applyPatch({
      fontSize: 'medium',
      contrastMode: 'normal',
      reducedMotion: false,
      lineSpacing: 'normal',
      letterSpacing: 'normal',
      simplifiedLanguage: false,
      captionsEnabled: false,
      screenReaderOptimized: false,
      keyboardNavigation: false,
    });
  };

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div className="page-header">
        <div>
          <div className="row">
            <Accessibility size={24} />
            <h1 className="page-title">Preferências e AURA Inclusive</h1>
          </div>
          <p className="page-subtitle">
            Personalize leitura, contraste, movimento, linguagem e navegação. Todas as opções são
            independentes e nunca classificam você nem inferem condições pessoais.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-outline"
          disabled={saving || loading}
          onClick={() => void resetDefaults()}
        >
          <RotateCcw size={16} />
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

      <div className="grid grid-2">
        <section className="card stack">
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Leitura e Visualização</h2>

          <div className="field">
            <label htmlFor="pref-font-size">Tamanho da fonte</label>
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
              <option value="small">Pequena</option>
              <option value="medium">Média (padrão)</option>
              <option value="large">Grande</option>
              <option value="extra_large">Extra grande</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="pref-contrast">Modo de contraste</label>
            <select
              id="pref-contrast"
              className="select"
              value={preferences.contrastMode}
              disabled={saving}
              onChange={(e) =>
                void applyPatch({
                  contrastMode: e.target.value as UserPreferences['contrastMode'],
                })
              }
            >
              <option value="normal">Contraste padrão</option>
              <option value="high">Alto contraste</option>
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
              <option value="normal">Normal</option>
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
              <option value="normal">Normal</option>
              <option value="increased">Aumentado</option>
            </select>
          </div>
        </section>

        <section className="card stack">
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Interação, Linguagem e Tecnologias Assistivas</h2>

          {[
            {
              key: 'reducedMotion' as const,
              label: 'Reduzir animações e movimentos',
              help: 'Desativa transições visuais intensas em toda a interface.',
            },
            {
              key: 'simplifiedLanguage' as const,
              label: 'Linguagem simplificada',
              help: 'Prioriza respostas e textos mais curtos e diretos no Agente AURA.',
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
              label: 'Destaque reforçado de navegação por teclado',
              help: 'Exibe anel de foco de alto destaque ao navegar usando Tab.',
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
                style={{ width: '22px', height: '22px' }}
              />
            </label>
          ))}
        </section>
      </div>
    </div>
  );
}
