import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, BookOpen, Bot, Compass, Sparkles } from 'lucide-react';
import { ErrorState, LoadingState } from '../components/StateFeedback';
import { ApiError, apiRequest } from '../services/api';
import type { DashboardData } from '../types/aura';

const STATUS_BADGE_MAP: Record<
  DashboardData['modules'][number]['status'],
  { label: string; tone: string }
> = {
  available: { label: 'Disponível', tone: 'success' },
  in_development: { label: 'Em desenvolvimento', tone: 'warning' },
  planned: { label: 'Planejado', tone: 'info' },
  unavailable: { label: 'Indisponível', tone: 'danger' },
};

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiRequest<DashboardData>('/dashboard');
      setData(response);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Falha ao carregar o dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  if (loading) return <LoadingState label="Carregando seu painel AURA..." />;
  if (error || !data) return <ErrorState message={error ?? 'Erro inesperado.'} onRetry={() => void loadDashboard()} />;

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <section className="card card-highlight stack">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div>
            <span className="pill-badge hero-badge">
              @{data.profile.avatarName} • Nível {data.hierarchy.currentLevel.title}
            </span>
            <h1 className="page-title" style={{ marginTop: '0.65rem' }}>
              {data.greeting}
            </h1>
            <p className="hero-lead" style={{ margin: '0.35rem 0 0', maxWidth: '64ch' }}>
              {data.hierarchy.competencyFeedback}
            </p>
          </div>
          <div className="row">
            <Link to="/pills" className="btn btn-primary">
              <BookOpen size={17} aria-hidden="true" />
              <span>Ir para Pílulas</span>
            </Link>
            <Link to="/agent" className="btn btn-secondary">
              <Bot size={17} aria-hidden="true" />
              <span>Agente AURA</span>
            </Link>
          </div>
        </div>

        <div className="stack" style={{ gap: '0.4rem' }}>
          <div className="row" style={{ justifyContent: 'space-between', fontSize: '0.9rem' }}>
            <span>
              Evolução para{' '}
              <strong>{data.hierarchy.nextLevel?.title ?? 'Nível Máximo Alcançado'}</strong>
            </span>
            <span>{data.hierarchy.progressPercentToNext}%</span>
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-label="Progresso da hierarquia"
            aria-valuenow={data.hierarchy.progressPercentToNext}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="progress-fill"
              style={{ width: `${data.hierarchy.progressPercentToNext}%` }}
            />
          </div>
        </div>
      </section>

      {data.alerts.length > 0 && (
        <section className="grid grid-2" aria-label="Alertas e orientações">
          {data.alerts.map((alert) => (
            <div
              key={alert.id}
              className={`alert-box ${alert.severity === 'attention' ? 'warning' : ''} stack`}
              style={{ gap: '0.5rem' }}
            >
              <strong>{alert.title}</strong>
              <p style={{ margin: 0 }}>{alert.description}</p>
              <div>
                <Link to={alert.actionPath} className="btn btn-outline">
                  Acessar
                </Link>
              </div>
            </div>
          ))}
        </section>
      )}

      <section className="grid grid-4" aria-label="Indicadores reais de progresso">
        <div className="card">
          <span className="muted" style={{ fontSize: '0.85rem' }}>Pontos acumulados</span>
          <div style={{ fontSize: '1.85rem', fontWeight: 700 }}>{data.progress.points}</div>
        </div>
        <div className="card">
          <span className="muted" style={{ fontSize: '0.85rem' }}>Pílulas lidas</span>
          <div style={{ fontSize: '1.85rem', fontWeight: 700 }}>
            {data.progress.pillsRead} / {data.progress.totalPills}
          </div>
        </div>
        <div className="card">
          <span className="muted" style={{ fontSize: '0.85rem' }}>Quizzes aprovados</span>
          <div style={{ fontSize: '1.85rem', fontWeight: 700 }}>{data.progress.quizzesPassed}</div>
        </div>
        <div className="card">
          <span className="muted" style={{ fontSize: '0.85rem' }}>Medalhas conquistadas</span>
          <div style={{ fontSize: '1.85rem', fontWeight: 700 }}>
            {data.progress.earnedBadges} / {data.progress.totalBadges}
          </div>
        </div>
      </section>

      <div className="grid grid-2">
        <section className="card stack">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div className="row">
              <Sparkles size={18} aria-hidden="true" />
              <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Pílulas recomendadas</h2>
            </div>
            <Link to="/pills">Ver todas</Link>
          </div>
          {data.recommendedPills.length === 0 ? (
            <p className="muted" style={{ margin: 0 }}>
              Você já explorou todas as pílulas disponíveis no momento.
            </p>
          ) : (
            <div className="stack">
              {data.recommendedPills.map((pill) => (
                <div
                  key={pill.id}
                  className="alert-box row"
                  style={{ justifyContent: 'space-between' }}
                >
                  <div>
                    <span className="pill-badge">{pill.categoryLabel}</span>
                    <div style={{ fontWeight: 600, marginTop: '0.35rem' }}>{pill.title}</div>
                  </div>
                  <Link to={`/pills/${pill.id}`} className="btn btn-secondary">
                    Ler <ArrowRight size={15} />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card stack">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div className="row">
              <Award size={18} aria-hidden="true" />
              <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Medalhas recentes</h2>
            </div>
            <Link to="/badges">Catálogo completo</Link>
          </div>
          {data.recentBadges.length === 0 ? (
            <p className="muted" style={{ margin: 0 }}>
              Leia uma pílula ou responda ao quiz para desbloquear suas primeiras medalhas.
            </p>
          ) : (
            <div className="stack">
              {data.recentBadges.map((badge) => (
                <div
                  key={badge.id}
                  className="alert-box row"
                  style={{ justifyContent: 'space-between' }}
                >
                  <div>
                    <strong>{badge.name}</strong>
                    <div className="muted" style={{ fontSize: '0.85rem' }}>
                      {badge.description}
                    </div>
                  </div>
                  <span className="pill-badge success">+{badge.pointsBonus} pts</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="card stack">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div className="row">
            <Compass size={18} aria-hidden="true" />
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Histórico resumido</h2>
          </div>
          <Link to="/hierarchy">Ver hierarquia</Link>
        </div>
        {data.recentHistory.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>
            Nenhuma atividade registrada ainda. Seu histórico aparecerá aqui conforme você ler pílulas e fizer quizzes.
          </p>
        ) : (
          <div className="grid grid-3">
            {data.recentHistory.map((item) => (
              <div key={item.id} className="alert-box stack" style={{ gap: '0.35rem' }}>
                <span className="pill-badge">{item.type === 'read' ? 'Leitura' : 'Quiz'}</span>
                <strong>{item.title}</strong>
                <span className="muted" style={{ fontSize: '0.85rem' }}>
                  {item.detail}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card stack">
        <h2 style={{ margin: 0, fontSize: '1.2rem' }}>Módulos da plataforma AURA</h2>
        <div className="grid grid-3">
          {data.modules.map((mod) => {
            const badge = STATUS_BADGE_MAP[mod.status];
            return (
              <div key={mod.key} className="alert-box stack" style={{ justifyContent: 'space-between' }}>
                <div className="stack" style={{ gap: '0.45rem' }}>
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <strong>{mod.name}</strong>
                    <span className={`pill-badge ${badge.tone}`}>{badge.label}</span>
                  </div>
                  <p className="muted" style={{ margin: 0, fontSize: '0.88rem' }}>
                    {mod.description}
                  </p>
                  <div className="muted" style={{ fontSize: '0.8rem' }}>
                    Registros: <strong>{mod.metrics.itemsCount}</strong>
                    {mod.metrics.pendingAlertsCount > 0 && (
                      <> • Pendentes: <strong>{mod.metrics.pendingAlertsCount}</strong></>
                    )}
                  </div>
                </div>
                <div>
                  <Link to={mod.path} className="btn btn-outline" style={{ width: '100%' }}>
                    Abrir módulo
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
