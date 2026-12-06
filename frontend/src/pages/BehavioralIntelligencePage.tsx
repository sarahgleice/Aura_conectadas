import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  BookOpen,
  CheckCircle2,
  ShieldCheck,
  ShieldOff,
  Sparkles,
} from 'lucide-react';
import { ErrorState, LoadingState } from '../components/StateFeedback';
import { ApiError, apiRequest } from '../services/api';
import type { BehavioralOverviewResponse } from '../types/aura';

export function BehavioralIntelligencePage() {
  const [data, setData] = useState<BehavioralOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [trackAgent, setTrackAgent] = useState(true);
  const [trackSafety, setTrackSafety] = useState(true);
  const [trackLearning, setTrackLearning] = useState(true);

  const [patternCode, setPatternCode] = useState('pressao_psicologica');
  const [situationText, setSituationText] = useState('');

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<BehavioralOverviewResponse>('/behavioral/overview');
      setData(res);
      setTrackAgent(res.consent.trackAgentInteractions);
      setTrackSafety(res.consent.trackSafetyChecks);
      setTrackLearning(res.consent.trackLearningProgress);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Erro ao carregar Inteligência Comportamental.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const handleSaveConsent = async (consentedValue: boolean) => {
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await apiRequest<{ message: string }>('/behavioral/consent', {
        method: 'PUT',
        body: JSON.stringify({
          consented: consentedValue,
          trackAgentInteractions: trackAgent,
          trackSafetyChecks: trackSafety,
          trackLearningProgress: trackLearning,
        }),
      });
      setFeedback(res.message);
      await loadOverview();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao atualizar consentimento.');
    } finally {
      setSaving(false);
    }
  };

  const handleRevoke = async (purgeHistory: boolean) => {
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await apiRequest<{ message: string }>('/behavioral/consent/revoke', {
        method: 'POST',
        body: JSON.stringify({ purgeHistory }),
      });
      setFeedback(res.message);
      await loadOverview();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao revogar consentimento.');
    } finally {
      setSaving(false);
    }
  };

  const handleRecordVoluntary = async (e: FormEvent) => {
    e.preventDefault();
    if (!situationText.trim()) return;
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      await apiRequest('/behavioral/events', {
        method: 'POST',
        body: JSON.stringify({
          patternCode,
          situationText: situationText.trim(),
        }),
      });
      setSituationText('');
      setFeedback('Situação registrada com consentimento ativo.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao registrar situação.');
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateAssessment = async () => {
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      await apiRequest('/behavioral/assessments/generate', {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setFeedback('Nova avaliação contextual gerada com suas interações internas.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao gerar avaliação.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState label="Carregando Inteligência Comportamental..." />;
  if (error && !data) {
    return <ErrorState message={error} onRetry={() => void loadOverview()} />;
  }
  if (!data) return null;

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div className="page-header">
        <div>
          <div className="row">
            <Activity size={24} aria-hidden="true" />
            <h1 className="page-title">Inteligência Comportamental</h1>
            <span className={`pill-badge ${data.consent.consented ? 'success' : 'warning'}`}>
              {data.consent.consented ? 'Acompanhamento autorizado' : 'Acompanhamento desativado'}
            </span>
          </div>
          <p className="page-subtitle">{data.howItWorks.purpose}</p>
        </div>
        {data.consent.consented && (
          <button
            type="button"
            className="btn btn-primary"
            disabled={saving}
            onClick={() => void handleGenerateAssessment()}
          >
            <Sparkles size={16} aria-hidden="true" />
            <span>Gerar avaliação contextual</span>
          </button>
        )}
      </div>

      {feedback && (
        <div className="alert-box success" role="status">
          {feedback}
        </div>
      )}

      {error && (
        <div className="alert-box danger" role="alert">
          {error}
        </div>
      )}

      <section className="card stack">
        <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Como funciona e limites éticos</h2>
        <p style={{ margin: 0 }}>{data.howItWorks.onlyInternalInteractions}</p>
        <ul style={{ margin: 0, paddingLeft: '1.25rem' }} className="stack">
          {data.howItWorks.neverDoes.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <div className="alert-box info">{data.howItWorks.limitationsNotice}</div>
      </section>

      <section className="card stack">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div className="row">
            {data.consent.consented ? (
              <ShieldCheck size={20} aria-hidden="true" />
            ) : (
              <ShieldOff size={20} aria-hidden="true" />
            )}
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Controle de Consentimento</h2>
          </div>
          {data.consent.consentedAt && (
            <span className="muted" style={{ fontSize: '0.85rem' }}>
              Autorizado em {new Date(data.consent.consentedAt).toLocaleString('pt-BR')}
            </span>
          )}
        </div>

        <div className="grid grid-3">
          <label className="alert-box row" style={{ cursor: 'pointer', justifyContent: 'space-between' }}>
            <span>Interações autorizadas com Agente AURA</span>
            <input
              type="checkbox"
              checked={trackAgent}
              onChange={(e) => setTrackAgent(e.target.checked)}
            />
          </label>
          <label className="alert-box row" style={{ cursor: 'pointer', justifyContent: 'space-between' }}>
            <span>Análises nas Lombadas de Segurança</span>
            <input
              type="checkbox"
              checked={trackSafety}
              onChange={(e) => setTrackSafety(e.target.checked)}
            />
          </label>
          <label className="alert-box row" style={{ cursor: 'pointer', justifyContent: 'space-between' }}>
            <span>Evolução de Pílulas e Quizzes</span>
            <input
              type="checkbox"
              checked={trackLearning}
              onChange={(e) => setTrackLearning(e.target.checked)}
            />
          </label>
        </div>

        <div className="row" style={{ flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary"
            disabled={saving}
            onClick={() => void handleSaveConsent(true)}
          >
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>
              {data.consent.consented ? 'Atualizar preferências' : 'Autorizar acompanhamento'}
            </span>
          </button>

          {data.consent.consented && (
            <>
              <button
                type="button"
                className="btn btn-outline"
                disabled={saving}
                onClick={() => void handleRevoke(false)}
              >
                Revogar consentimento (manter histórico)
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={saving}
                onClick={() => void handleRevoke(true)}
              >
                Revogar e apagar histórico
              </button>
            </>
          )}
        </div>
      </section>

      <div className="grid grid-2">
        <section className="card stack">
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Registrar observação voluntária</h2>
          <form className="stack" onSubmit={(e) => void handleRecordVoluntary(e)}>
            <label htmlFor="behav-pattern" style={{ fontWeight: 600 }}>
              Padrão observado
            </label>
            <select
              id="behav-pattern"
              className="input"
              value={patternCode}
              onChange={(e) => setPatternCode(e.target.value)}
              disabled={!data.consent.consented || saving}
            >
              {data.patternCatalog.map((pat) => (
                <option key={pat.code} value={pat.code}>
                  {pat.label}
                </option>
              ))}
            </select>

            <label htmlFor="behav-text" style={{ fontWeight: 600 }}>
              Descrição da situação dentro do seu contexto
            </label>
            <textarea
              id="behav-text"
              className="input"
              rows={3}
              maxLength={1000}
              placeholder="Ex.: Alguém insistiu para que eu não comentasse com minha família..."
              value={situationText}
              onChange={(e) => setSituationText(e.target.value)}
              disabled={!data.consent.consented || saving}
              required
            />

            <button
              type="submit"
              className="btn btn-primary"
              disabled={!data.consent.consented || saving}
            >
              Registrar na Inteligência Comportamental
            </button>
            {!data.consent.consented && (
              <span className="muted" style={{ fontSize: '0.85rem' }}>
                Autorize o acompanhamento acima para habilitar registros voluntários.
              </span>
            )}
          </form>
        </section>

        <section className="card stack">
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Evolução de Competências</h2>
          <div className="stack">
            {data.competencyEvolution.map((comp) => (
              <div key={comp.area} className="stack" style={{ gap: '0.35rem' }}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <strong>{comp.area}</strong>
                  <span>{comp.levelPercent}%</span>
                </div>
                <div
                  className="progress-track"
                  role="progressbar"
                  aria-label={comp.area}
                  aria-valuenow={comp.levelPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div className="progress-fill" style={{ width: `${comp.levelPercent}%` }} />
                </div>
                <span className="muted" style={{ fontSize: '0.84rem' }}>
                  {comp.evidenceSummary}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="card stack">
        <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Padrões identificados e histórico</h2>
        {data.identifiedPatterns.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>
            Nenhum padrão registrado até o momento. Suas interações autorizadas no Agente AURA,
            nas Lombadas ou registros voluntários aparecerão aqui.
          </p>
        ) : (
          <div className="grid grid-3">
            {data.identifiedPatterns.map((pat) => (
              <div key={pat.patternCode} className="alert-box warning stack" style={{ gap: '0.35rem' }}>
                <strong>{pat.label}</strong>
                <span>{pat.occurrences} ocorrência(s) observada(s)</span>
                <span className="muted" style={{ fontSize: '0.82rem' }}>
                  Atenção máxima: {pat.highestSeverity}
                </span>
              </div>
            ))}
          </div>
        )}

        {data.events.length > 0 && (
          <div className="stack" style={{ gap: '0.5rem' }}>
            <h3 style={{ margin: 0, fontSize: '1rem' }}>Eventos recentes</h3>
            {data.events.map((ev) => (
              <div key={ev.id} className="alert-box row" style={{ justifyContent: 'space-between' }}>
                <div>
                  <strong>{ev.patternLabel}</strong>
                  <p style={{ margin: '0.25rem 0 0' }}>{ev.contextSummary}</p>
                </div>
                <span className="muted" style={{ fontSize: '0.82rem' }}>
                  {new Date(ev.createdAt).toLocaleString('pt-BR')}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {data.assessments.length > 0 && (
        <section className="card stack">
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Histórico de Avaliações Contextuais</h2>
          {data.assessments.map((ass) => (
            <div key={ass.id} className="alert-box stack" style={{ gap: '0.4rem' }}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <strong>{ass.summary}</strong>
                <span className="muted" style={{ fontSize: '0.82rem' }}>
                  {new Date(ass.createdAt).toLocaleString('pt-BR')}
                </span>
              </div>
              <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
                {ass.recommendations.map((rec) => (
                  <li key={rec}>{rec}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}

      <section className="card stack">
        <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
          Recomendações e Pílulas relacionadas
        </h2>
        <ul style={{ margin: 0, paddingLeft: '1.25rem' }}>
          {data.recommendations.map((rec) => (
            <li key={rec}>{rec}</li>
          ))}
        </ul>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          {data.recommendedPills.map((pill) => (
            <Link key={pill.id} to={`/pills/${pill.id}`} className="btn btn-secondary">
              <BookOpen size={15} aria-hidden="true" />
              <span>{pill.title}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
