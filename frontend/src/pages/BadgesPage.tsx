import { useCallback, useEffect, useState } from 'react';
import { Award, Lock } from 'lucide-react';
import { ErrorState, LoadingState } from '../components/StateFeedback';
import { ApiError, apiRequest } from '../services/api';
import type { KnowledgeBadgeItem } from '../types/aura';

interface BadgesResponse {
  summary: { earnedCount: number; totalCount: number };
  badges: KnowledgeBadgeItem[];
}

export function BadgesPage() {
  const [data, setData] = useState<BadgesResponse | null>(null);
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'earned' | 'locked'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBadges = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<BadgesResponse>('/knowledge/badges');
      setData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao carregar medalhas.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBadges();
  }, [loadBadges]);

  if (loading) return <LoadingState label="Carregando catálogo de medalhas..." />;
  if (error || !data) return <ErrorState message={error ?? 'Erro inesperado.'} onRetry={() => void loadBadges()} />;

  const categories = Array.from(
    new Map(data.badges.map((b) => [b.category, b.categoryLabel])).entries()
  );

  const filtered = data.badges.filter((badge) => {
    if (filterCategory && badge.category !== filterCategory) return false;
    if (filterStatus === 'earned' && !badge.earned) return false;
    if (filterStatus === 'locked' && badge.earned) return false;
    return true;
  });

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Medalhas da AURA</h1>
          <p className="page-subtitle">
            Catálogo de 30 conquistas independentes da hierarquia, baseadas em descoberta,
            consistência, segurança, pensamento crítico, comunidade e autonomia tecnológica.
          </p>
        </div>
        <div className="card" style={{ padding: '0.85rem 1.25rem' }}>
          <span className="muted" style={{ fontSize: '0.82rem', display: 'block' }}>
            Conquistadas
          </span>
          <strong style={{ fontSize: '1.4rem' }}>
            {data.summary.earnedCount} / {data.summary.totalCount}
          </strong>
        </div>
      </div>

      <section className="card grid grid-2">
        <div className="field">
          <label htmlFor="badge-cat-filter">Filtrar por categoria</label>
          <select
            id="badge-cat-filter"
            className="select"
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
          >
            <option value="">Todas as categorias</option>
            {categories.map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="badge-status-filter">Status</label>
          <select
            id="badge-status-filter"
            className="select"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as 'all' | 'earned' | 'locked')}
          >
            <option value="all">Todas ({data.badges.length})</option>
            <option value="earned">Conquistadas ({data.summary.earnedCount})</option>
            <option value="locked">
              Bloqueadas ({data.summary.totalCount - data.summary.earnedCount})
            </option>
          </select>
        </div>
      </section>

      <div className="grid grid-3">
        {filtered.map((badge) => {
          const percent = Math.min(
            100,
            Math.round((badge.currentProgress / badge.targetProgress) * 100)
          );
          return (
            <article key={badge.id} className="card stack" style={{ justifyContent: 'space-between' }}>
              <div className="stack" style={{ gap: '0.55rem' }}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <span className="pill-badge">{badge.categoryLabel}</span>
                  <span className={`pill-badge ${badge.earned ? 'success' : 'info'}`}>
                    {badge.earned ? (
                      <>
                        <Award size={14} /> Conquistada
                      </>
                    ) : (
                      <>
                        <Lock size={14} /> Bloqueada
                      </>
                    )}
                  </span>
                </div>

                <h2 style={{ margin: 0, fontSize: '1.1rem' }}>{badge.name}</h2>
                <p className="muted" style={{ margin: 0, fontSize: '0.9rem' }}>
                  {badge.description}
                </p>
                <div className="alert-box" style={{ fontSize: '0.85rem' }}>
                  <strong>Critério:</strong> {badge.criteriaDescription}
                </div>
              </div>

              <div className="stack" style={{ gap: '0.4rem' }}>
                <div className="row" style={{ justifyContent: 'space-between', fontSize: '0.84rem' }}>
                  <span>
                    Progresso: {badge.currentProgress} / {badge.targetProgress}
                  </span>
                  <strong>+{badge.pointsBonus} pts</strong>
                </div>
                <div
                  className="progress-track"
                  role="progressbar"
                  aria-label={`Progresso de ${badge.name}`}
                  aria-valuenow={percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div className="progress-fill" style={{ width: `${percent}%` }} />
                </div>
                {badge.earned && badge.earnedAt && (
                  <span className="muted" style={{ fontSize: '0.8rem' }}>
                    Conquistada em {new Date(badge.earnedAt).toLocaleDateString('pt-BR')}
                  </span>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
