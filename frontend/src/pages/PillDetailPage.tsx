import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ClipboardCheck, Clock, Eye } from 'lucide-react';
import { ErrorState, LoadingState } from '../components/StateFeedback';
import { usePreferences } from '../contexts/PreferencesContext';
import { ApiError, apiRequest } from '../services/api';
import type { HierarchyLevelInfo, KnowledgeBadgeItem, KnowledgePillDetail } from '../types/aura';

interface MarkReadResponse {
  pillId: string;
  readAt: string;
  pointsAwarded: number;
  totalUserPoints: number;
  newlyEarnedBadges: KnowledgeBadgeItem[];
  currentHierarchy: HierarchyLevelInfo;
}

export function PillDetailPage() {
  const { pillId } = useParams<{ pillId: string }>();
  const { preferences, updatePreferences } = usePreferences();

  const [pill, setPill] = useState<KnowledgePillDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [readResult, setReadResult] = useState<MarkReadResponse | null>(null);

  const loadPill = useCallback(async () => {
    if (!pillId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{ pill: KnowledgePillDetail }>(`/knowledge/pills/${pillId}`);
      setPill(res.pill);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao carregar pílula.');
    } finally {
      setLoading(false);
    }
  }, [pillId]);

  useEffect(() => {
    setReadResult(null);
    void loadPill();
  }, [loadPill]);

  const handleMarkRead = async () => {
    if (!pillId) return;
    setMarking(true);
    setError(null);
    try {
      const result = await apiRequest<MarkReadResponse>(`/knowledge/pills/${pillId}/read`, {
        method: 'POST',
      });
      setReadResult(result);
      setPill((prev) => (prev ? { ...prev, isRead: true, readAt: result.readAt } : prev));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Não foi possível registrar leitura.');
    } finally {
      setMarking(false);
    }
  };

  if (loading) return <LoadingState label="Abrindo Pílula do Conhecimento..." />;
  if (error && !pill) return <ErrorState message={error} onRetry={() => void loadPill()} />;
  if (!pill) return null;

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <Link to="/pills" className="btn btn-outline">
          <ArrowLeft size={16} />
          <span>Voltar para Pílulas</span>
        </Link>

        <div className="row" aria-label="Ajustes rápidos de leitura AURA Inclusive">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() =>
              void updatePreferences({
                fontSize: preferences.fontSize === 'large' ? 'medium' : 'large',
              })
            }
          >
            <Eye size={16} />
            <span>{preferences.fontSize === 'large' ? 'Fonte padrão' : 'Ampliar fonte'}</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() =>
              void updatePreferences({
                contrastMode: preferences.contrastMode === 'high' ? 'normal' : 'high',
              })
            }
          >
            <span>
              {preferences.contrastMode === 'high' ? 'Contraste padrão' : 'Alto contraste'}
            </span>
          </button>
        </div>
      </div>

      <article className="card stack" style={{ gap: '1.25rem' }}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div className="row">
            <span className="pill-badge">{pill.categoryLabel}</span>
            {pill.isDemoContent && <span className="pill-badge info">Conteúdo demonstrativo</span>}
          </div>
          <span className="muted row" style={{ gap: '0.35rem', fontSize: '0.9rem' }}>
            <Clock size={15} /> {pill.estimatedReadMinutes} min de leitura
          </span>
        </div>

        <div>
          <h1 className="page-title">{pill.title}</h1>
          <p className="page-subtitle">{pill.description}</p>
        </div>

        <div className="alert-box">
          <strong>Resumo:</strong> {pill.content.summary}
        </div>

        {pill.content.sections.map((section) => (
          <section key={section.heading} className="stack" style={{ gap: '0.45rem' }}>
            <h2 style={{ margin: 0, fontSize: '1.2rem' }}>{section.heading}</h2>
            <p style={{ margin: 0 }}>{section.body}</p>
          </section>
        ))}

        <div className="grid grid-2">
          <section className="alert-box stack" style={{ gap: '0.5rem' }}>
            <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Sinais de atenção</h3>
            <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
              {pill.attentionSignals.map((sig) => (
                <li key={sig}>{sig}</li>
              ))}
            </ul>
          </section>

          <section className="alert-box stack" style={{ gap: '0.5rem' }}>
            <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Orientações práticas</h3>
            <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
              {pill.practicalGuidance.map((guide) => (
                <li key={guide}>{guide}</li>
              ))}
            </ul>
          </section>
        </div>

        {pill.everydayExamples.length > 0 && (
          <section className="alert-box stack" style={{ gap: '0.5rem' }}>
            <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Exemplos cotidianos</h3>
            <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
              {pill.everydayExamples.map((ex) => (
                <li key={ex}>{ex}</li>
              ))}
            </ul>
          </section>
        )}

        {pill.references.length > 0 && (
          <div className="muted" style={{ fontSize: '0.86rem' }}>
            <strong>Referências:</strong> {pill.references.join(' • ')}
          </div>
        )}

        {error && (
          <div className="alert-box danger" role="alert">
            {error}
          </div>
        )}

        {readResult && (
          <div className="alert-box success stack" role="status">
            <strong>Leitura registrada com sucesso!</strong>
            <span>
              {readResult.pointsAwarded > 0
                ? `+${readResult.pointsAwarded} pontos adicionados (total: ${readResult.totalUserPoints} pts).`
                : `Leitura já registrada anteriormente (total: ${readResult.totalUserPoints} pts).`}
            </span>
            {readResult.newlyEarnedBadges.length > 0 && (
              <span>
                Medalhas desbloqueadas:{' '}
                <strong>{readResult.newlyEarnedBadges.map((b) => b.name).join(', ')}</strong>
              </span>
            )}
          </div>
        )}

        <div className="row" style={{ justifyContent: 'space-between', paddingTop: '0.5rem' }}>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={marking}
            onClick={() => void handleMarkRead()}
          >
            <CheckCircle2 size={18} />
            <span>
              {marking
                ? 'Registrando...'
                : pill.isRead
                  ? 'Leitura concluída'
                  : 'Marcar como lida'}
            </span>
          </button>

          <Link to={`/pills/${pill.id}/quiz`} className="btn btn-primary">
            <ClipboardCheck size={18} />
            <span>Responder Quiz de Compreensão (3 perguntas)</span>
          </Link>
        </div>
      </article>

      {pill.relatedPills.length > 0 && (
        <section className="card stack">
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Conteúdos relacionados</h2>
          <div className="grid grid-3">
            {pill.relatedPills.map((rel) => (
              <div key={rel.id} className="alert-box stack" style={{ justifyContent: 'space-between' }}>
                <div>
                  <span className="pill-badge">{rel.categoryLabel}</span>
                  <h3 style={{ margin: '0.45rem 0 0', fontSize: '1rem' }}>{rel.title}</h3>
                </div>
                <Link to={`/pills/${rel.id}`} className="btn btn-outline">
                  Abrir pílula
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
