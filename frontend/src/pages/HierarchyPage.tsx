import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Compass } from 'lucide-react';
import { ErrorState, LoadingState } from '../components/StateFeedback';
import { ApiError, apiRequest } from '../services/api';
import type { HierarchyOverview } from '../types/aura';

export function HierarchyPage() {
  const [hierarchy, setHierarchy] = useState<HierarchyOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHierarchy = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{ hierarchy: HierarchyOverview }>('/knowledge/hierarchy');
      setHierarchy(res.hierarchy);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao carregar hierarquia.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHierarchy();
  }, [loadHierarchy]);

  if (loading) return <LoadingState label="Calculando evolução e hierarquia..." />;
  if (error || !hierarchy) return <ErrorState message={error ?? 'Erro inesperado.'} onRetry={() => void loadHierarchy()} />;

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Hierarquia de Autonomia</h1>
          <p className="page-subtitle">
            Sua progressão automática combina leitura, compreensão nos quizzes e diversidade de
            categorias exploradas.
          </p>
        </div>
        <Link to="/pills" className="btn btn-primary">
          Explorar Pílulas
        </Link>
      </div>

      <section className="card card-highlight stack">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div className="row">
            <Compass size={26} aria-hidden="true" />
            <div>
              <div className="hero-caption">Nível atual</div>
              <strong style={{ fontSize: '1.6rem' }}>{hierarchy.currentLevel.title}</strong>
            </div>
          </div>
          <span className="pill-badge hero-badge">
            {hierarchy.metrics.totalPoints} pontos acumulados
          </span>
        </div>

        <p style={{ margin: 0 }}>{hierarchy.competencyFeedback}</p>

        <div className="stack" style={{ gap: '0.35rem' }}>
          <div className="row" style={{ justifyContent: 'space-between', fontSize: '0.9rem' }}>
            <span>
              {hierarchy.nextLevel
                ? `Progresso para ${hierarchy.nextLevel.title}`
                : 'Todos os níveis alcançados'}
            </span>
            <strong>{hierarchy.progressPercentToNext}%</strong>
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-label="Progresso para o próximo nível"
            aria-valuenow={hierarchy.progressPercentToNext}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="progress-fill"
              style={{ width: `${hierarchy.progressPercentToNext}%` }}
            />
          </div>
        </div>
      </section>

      {hierarchy.nextCriteriaBreakdown.length > 0 && (
        <section className="card stack">
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
            Critérios para avançar para {hierarchy.nextLevel?.title}
          </h2>
          <div className="grid grid-3">
            {hierarchy.nextCriteriaBreakdown.map((crit) => (
              <div key={crit.label} className="alert-box stack" style={{ gap: '0.4rem' }}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <strong>{crit.label}</strong>
                  <span className={`pill-badge ${crit.met ? 'success' : 'info'}`}>
                    {crit.current} / {crit.target}
                  </span>
                </div>
                <div
                  className="progress-track"
                  role="progressbar"
                  aria-label={crit.label}
                  aria-valuenow={Math.min(100, Math.round((crit.current / crit.target) * 100))}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="progress-fill"
                    style={{
                      width: `${Math.min(100, Math.round((crit.current / crit.target) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="grid grid-2">
        {hierarchy.levels.map((lvl) => (
          <article key={lvl.code} className="card stack">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <h3 style={{ margin: 0 }}>
                {lvl.order}. {lvl.title}
              </h3>
              <span className={`pill-badge ${lvl.achieved ? 'success' : 'info'}`}>
                {lvl.achieved ? (
                  <>
                    <CheckCircle2 size={14} /> Conquistado
                  </>
                ) : (
                  'Próximo marco'
                )}
              </span>
            </div>
            <p className="muted" style={{ margin: 0 }}>
              {lvl.description}
            </p>
            <div className="alert-box" style={{ fontSize: '0.88rem' }}>
              <strong>Critério:</strong> {lvl.criteriaSummary}
            </div>
            <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.9rem' }}>
              {lvl.competencies.map((comp) => (
                <li key={comp}>{comp}</li>
              ))}
            </ul>
          </article>
        ))}
      </section>

      <section className="card stack">
        <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Histórico de evolução</h2>
        {hierarchy.history.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>
            Seu histórico de níveis será registrado aqui.
          </p>
        ) : (
          <div className="stack">
            {hierarchy.history.map((item) => (
              <div
                key={item.level}
                className="alert-box row"
                style={{ justifyContent: 'space-between' }}
              >
                <div>
                  <strong>{item.title}</strong>
                  <div className="muted" style={{ fontSize: '0.86rem' }}>
                    {item.reason}
                  </div>
                </div>
                <span className="muted" style={{ fontSize: '0.85rem' }}>
                  {new Date(item.achievedAt).toLocaleDateString('pt-BR')}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
