import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, BookOpen, HelpCircle, Lightbulb, Users } from 'lucide-react';
import { ErrorState, LoadingState } from '../components/StateFeedback';
import { ApiError, apiRequest } from '../services/api';
import type { SocialOverviewResponse } from '../types/aura';

export function SocialIntelligencePage() {
  const [data, setData] = useState<SocialOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<SocialOverviewResponse>('/social/overview');
      setData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao carregar Inteligência Social.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  if (loading) return <LoadingState label="Carregando painel coletivo da Inteligência Social..." />;
  if (error || !data) {
    return <ErrorState message={error ?? 'Erro inesperado.'} onRetry={() => void loadOverview()} />;
  }

  const maxReads = Math.max(...data.mostConsultedCategories.map((c) => c.readsCount), 1);

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div className="page-header">
        <div>
          <div className="row">
            <Users size={24} aria-hidden="true" />
            <h1 className="page-title">Inteligência Social</h1>
            {data.sampleStatus.includesDemoBaseline ? (
              <span className="pill-badge warning">
                Dados agregados + referência demonstrativa
              </span>
            ) : (
              <span className="pill-badge success">Dados agregados anônimos</span>
            )}
          </div>
          <p className="page-subtitle">{data.privacyNotice}</p>
        </div>
        <Link to="/modules/support-forum" className="btn btn-secondary">
          Ir para Fórum de Apoio
        </Link>
      </div>

      <div className="alert-box info" role="note">
        <strong>Transparência estatística:</strong> {data.sampleStatus.sampleNotice}
      </div>

      <div className="grid grid-2">
        <section className="card stack">
          <div className="row">
            <BarChart3 size={19} aria-hidden="true" />
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
              Categorias mais consultadas e aprovação em quizzes
            </h2>
          </div>
          <div className="stack" style={{ gap: '0.75rem' }}>
            {data.mostConsultedCategories.slice(0, 6).map((cat) => {
              const widthPercent = Math.round((cat.readsCount / maxReads) * 100);
              return (
                <div key={cat.category} className="stack" style={{ gap: '0.25rem' }}>
                  <div className="row" style={{ justifyContent: 'space-between', fontSize: '0.9rem' }}>
                    <strong>{cat.label}</strong>
                    <span>
                      {cat.readsCount} leituras • {cat.quizPassRatePercent}% acerto
                    </span>
                  </div>
                  <div
                    className="progress-track"
                    role="progressbar"
                    aria-label={cat.label}
                    aria-valuenow={widthPercent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div className="progress-fill" style={{ width: `${widthPercent}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card stack">
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
            Padrões comportamentais agregados
          </h2>
          <div className="stack" style={{ gap: '0.75rem' }}>
            {data.behavioralAggregatePatterns.map((pat) => (
              <div key={pat.patternCode} className="stack" style={{ gap: '0.25rem' }}>
                <div className="row" style={{ justifyContent: 'space-between', fontSize: '0.9rem' }}>
                  <strong>{pat.label}</strong>
                  <span>{pat.percentage}%</span>
                </div>
                <div
                  className="progress-track"
                  role="progressbar"
                  aria-label={pat.label}
                  aria-valuenow={pat.percentage}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div className="progress-fill" style={{ width: `${pat.percentage}%` }} />
                </div>
              </div>
            ))}
          </div>

          <hr style={{ border: 0, borderTop: '1px solid var(--aura-border)', width: '100%' }} />

          <h3 style={{ margin: 0, fontSize: '1.02rem' }}>Tendências de ameaças corroboradas</h3>
          <div className="stack" style={{ gap: '0.45rem' }}>
            {data.threatCategoryTrends.map((t) => (
              <div key={t.category} className="alert-box row" style={{ justifyContent: 'space-between' }}>
                <span>{t.label}</span>
                <span className="pill-badge">
                  {t.corroboratedCount} padrão(ões) • {t.occurrencesCount} registro(s)
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="card stack">
        <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Temas recorrentes e tendências de preocupação</h2>
        <div className="grid grid-3">
          {data.recurrentThemes.map((item) => (
            <div key={item.theme} className="alert-box stack" style={{ gap: '0.35rem' }}>
              <span className="pill-badge">{item.trendLabel}</span>
              <strong>{item.theme}</strong>
              <span className="muted" style={{ fontSize: '0.85rem' }}>
                {item.mentionsCount} menções {item.isDemo ? '(referência demonstrativa)' : ''}
              </span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-2">
        <section className="card stack">
          <div className="row">
            <HelpCircle size={18} aria-hidden="true" />
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Dúvidas frequentes</h2>
          </div>
          <div className="stack">
            {data.frequentQuestions.map((faq) => (
              <div key={faq.question} className="alert-box stack" style={{ gap: '0.3rem' }}>
                <strong>{faq.question}</strong>
                <p style={{ margin: 0, fontSize: '0.92rem' }}>{faq.guidanceSummary}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="card stack">
          <div className="row">
            <Lightbulb size={18} aria-hidden="true" />
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
              Sugestões de novas Pílulas e leituras recomendadas
            </h2>
          </div>
          <div className="stack">
            {data.suggestedNewPills.map((sug) => (
              <div key={sug.proposedTitle} className="alert-box info stack" style={{ gap: '0.25rem' }}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <span className="pill-badge">{sug.categoryLabel}</span>
                  <span className="pill-badge warning">Prioridade {sug.priority}</span>
                </div>
                <strong>{sug.proposedTitle}</strong>
                <span style={{ fontSize: '0.88rem' }}>{sug.rationale}</span>
              </div>
            ))}
          </div>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            {data.recommendedExistingPills.map((pill) => (
              <Link key={pill.id} to={`/pills/${pill.id}`} className="btn btn-secondary">
                <BookOpen size={14} aria-hidden="true" />
                <span>{pill.title}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
