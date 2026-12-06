import { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, Trophy } from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from '../components/StateFeedback';
import { ApiError, apiRequest } from '../services/api';
import type { RankingOverview } from '../types/aura';

export function RankingPage() {
  const [ranking, setRanking] = useState<RankingOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadRanking = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<RankingOverview>('/knowledge/ranking');
      setRanking(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao carregar ranking.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRanking();
  }, [loadRanking]);

  const handleToggleVisibility = async () => {
    if (!ranking) return;
    setToggling(true);
    setNotice(null);
    setError(null);
    try {
      const res = await apiRequest<{ hidden: boolean; message: string }>(
        '/knowledge/ranking/visibility',
        {
          method: 'PATCH',
          body: JSON.stringify({ hidden: !ranking.currentUserHidden }),
        }
      );
      setNotice(res.message);
      await loadRanking();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Não foi possível alterar visibilidade.');
    } finally {
      setToggling(false);
    }
  };

  if (loading) return <LoadingState label="Carregando ranking por avatar..." />;
  if (error && !ranking) return <ErrorState message={error} onRetry={() => void loadRanking()} />;
  if (!ranking) return null;

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div className="page-header">
        <div>
          <div className="row">
            <Trophy size={24} />
            <h1 className="page-title">Ranking por Avatar</h1>
          </div>
          <p className="page-subtitle">{ranking.criteriaDescription}</p>
        </div>

        <button
          type="button"
          className="btn btn-secondary"
          disabled={toggling}
          onClick={() => void handleToggleVisibility()}
        >
          {ranking.currentUserHidden ? <Eye size={17} /> : <EyeOff size={17} />}
          <span>
            {ranking.currentUserHidden
              ? 'Exibir meu avatar no ranking'
              : 'Ocultar meu avatar do ranking'}
          </span>
        </button>
      </div>

      {notice && (
        <div className="alert-box success" role="status">
          {notice}
        </div>
      )}
      {error && (
        <div className="alert-box danger" role="alert">
          {error}
        </div>
      )}

      <section className="card row" style={{ justifyContent: 'space-between' }}>
        <div>
          <strong>Sua visibilidade:</strong>{' '}
          {ranking.currentUserHidden ? 'Oculta por privacidade' : 'Visível apenas pelo nome de avatar'}
        </div>
        <div>
          <strong>Sua posição atual:</strong>{' '}
          {ranking.currentUserPosition ? `${ranking.currentUserPosition}º lugar` : 'Oculta'}
        </div>
      </section>

      {ranking.entries.length === 0 ? (
        <EmptyState
          title="Nenhuma participante visível no ranking"
          description="Todas as contas optaram por permanecer ocultas ou ainda não há participantes."
        />
      ) : (
        <section className="card table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Posição</th>
                <th>Avatar</th>
                <th>Hierarquia</th>
                <th>Pontos</th>
                <th>Pílulas lidas</th>
                <th>Quizzes aprovados</th>
                <th>Medalhas</th>
              </tr>
            </thead>
            <tbody>
              {ranking.entries.map((entry) => (
                <tr
                  key={`${entry.position}-${entry.avatarName}`}
                  style={
                    entry.isCurrentUser
                      ? { background: 'var(--aura-violet-soft)', fontWeight: 600 }
                      : undefined
                  }
                >
                  <td>{entry.position}º</td>
                  <td>
                    @{entry.avatarName} {entry.isCurrentUser && <span className="pill-badge">Você</span>}
                  </td>
                  <td>{entry.hierarchyTitle}</td>
                  <td>{entry.points}</td>
                  <td>{entry.pillsRead}</td>
                  <td>{entry.quizzesPassed}</td>
                  <td>{entry.badgesCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
