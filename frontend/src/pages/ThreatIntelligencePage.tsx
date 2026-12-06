import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { GitMerge, Lock, ShieldAlert, ShieldCheck } from 'lucide-react';
import { ErrorState, LoadingState } from '../components/StateFeedback';
import { ApiError, apiRequest } from '../services/api';
import type {
  ThreatCategory,
  ThreatIndicatorRestricted,
  ThreatIntelligenceOverview,
  ThreatVerificationStatus,
} from '../types/aura';

const STATUS_LABELS: Record<ThreatVerificationStatus, string> = {
  reported: 'Reportado',
  under_review: 'Em análise',
  corroborated: 'Corroborado',
  verified_authority: 'Verificado por fonte autorizada',
  discarded: 'Descartado',
};

const CATEGORY_OPTIONS: Array<{ value: ThreatCategory; label: string }> = [
  { value: 'phishing_link', label: 'Phishing e Links Enganosos' },
  { value: 'fake_support', label: 'Falso Suporte Técnico ou Bancário' },
  { value: 'financial_scam', label: 'Golpes Financeiros e Renda Falsa' },
  { value: 'credential_theft', label: 'Roubo de Credenciais e Códigos' },
  { value: 'extortion_sextortion', label: 'Extorsão e Chantagem Digital' },
  { value: 'impersonation', label: 'Falsidade Ideológica e Perfil Falso' },
  { value: 'malicious_app', label: 'Aplicativos e Downloads Suspeitos' },
  { value: 'social_engineering', label: 'Engenharia Social e Pressão' },
];

export function ThreatIntelligencePage() {
  const [overview, setOverview] = useState<ThreatIntelligenceOverview | null>(null);
  const [indicators, setIndicators] = useState<ThreatIndicatorRestricted[]>([]);
  const [auditLogs, setAuditLogs] = useState<
    Array<{
      id: string;
      actorRole: string;
      action: string;
      targetType: string;
      createdAt: string;
    }>
  >([]);

  const [indicatorType, setIndicatorType] = useState('url_domain');
  const [reportValue, setReportValue] = useState('');
  const [reportCategory, setReportCategory] = useState<ThreatCategory>('phishing_link');
  const [reportChannel, setReportChannel] = useState('SMS / Mensageiro');
  const [reportNote, setReportNote] = useState('');

  const [fromIndId, setFromIndId] = useState('');
  const [toIndId, setToIndId] = useState('');
  const [relationType, setRelationType] = useState('co_ocorre_em_campanha');
  const [relationRationale, setRelationRationale] = useState('');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const ov = await apiRequest<ThreatIntelligenceOverview>('/threats/intelligence/overview');
      setOverview(ov);

      if (ov.viewerRole === 'analyst' || ov.viewerRole === 'admin') {
        const [indRes, auditRes] = await Promise.all([
          apiRequest<{ indicators: ThreatIndicatorRestricted[] }>(
            '/threats/intelligence/indicators'
          ),
          apiRequest<{
            logs: Array<{
              id: string;
              actorRole: string;
              action: string;
              targetType: string;
              createdAt: string;
            }>;
          }>('/threats/intelligence/audit'),
        ]);
        setIndicators(indRes.indicators);
        setAuditLogs(auditRes.logs);
        if (indRes.indicators.length >= 2 && !fromIndId && !toIndId) {
          setFromIndId(indRes.indicators[0]!.id);
          setToIndId(indRes.indicators[1]!.id);
        }
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Erro ao carregar Inteligência de Ameaças.'
      );
    } finally {
      setLoading(false);
    }
  }, [fromIndId, toIndId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSubmitReport = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await apiRequest<{ message: string }>('/threats/intelligence/reports', {
        method: 'POST',
        body: JSON.stringify({
          indicatorType,
          value: reportValue,
          category: reportCategory,
          channel: reportChannel,
          contextNote: reportNote,
        }),
      });
      setReportValue('');
      setReportNote('');
      setFeedback(res.message);
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao registrar ocorrência.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (
    indicatorId: string,
    verificationStatus: ThreatVerificationStatus
  ) => {
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    try {
      await apiRequest(`/threats/intelligence/indicators/${indicatorId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ verificationStatus }),
      });
      setFeedback('Status de verificação atualizado com registro em auditoria.');
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao atualizar status.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateCorrelation = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    try {
      await apiRequest('/threats/intelligence/correlations', {
        method: 'POST',
        body: JSON.stringify({
          fromIndicatorId: fromIndId,
          toIndicatorId: toIndId,
          relationType,
          rationale: relationRationale,
        }),
      });
      setRelationRationale('');
      setFeedback('Correlação entre indicadores registrada na base restrita.');
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao correlacionar indicadores.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState label="Carregando Inteligência de Ameaças..." />;
  if (error && !overview) return <ErrorState message={error} onRetry={() => void loadData()} />;
  if (!overview) return null;

  const isPrivileged = overview.viewerRole === 'analyst' || overview.viewerRole === 'admin';

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div className="page-header">
        <div>
          <div className="row">
            <ShieldAlert size={24} aria-hidden="true" />
            <h1 className="page-title">Inteligência de Ameaças</h1>
            <span className="pill-badge info">
              <Lock size={13} /> Base restrita e auditada
            </span>
          </div>
          <p className="page-subtitle">{overview.governanceNotice}</p>
        </div>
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

      <section className="grid grid-3" aria-label="Status de verificação na base">
        {overview.statusCounts.map((item) => (
          <div key={item.status} className="card">
            <span className="muted" style={{ fontSize: '0.84rem' }}>
              {STATUS_LABELS[item.status]}
            </span>
            <div style={{ fontSize: '1.75rem', fontWeight: 700 }}>{item.count}</div>
          </div>
        ))}
      </section>

      <div className="grid grid-2">
        <section className="card stack">
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
            Registrar ocorrência para triagem (sem exposição pessoal)
          </h2>
          <p className="muted" style={{ margin: 0, fontSize: '0.9rem' }}>
            Todo envio entra inicialmente como <strong>Reportado</strong>, com remoção automática de
            CPF, e-mail e telefone, sem nunca acusar pessoas físicas.
          </p>
          <form className="stack" onSubmit={(e) => void handleSubmitReport(e)}>
            <label htmlFor="ind-type" style={{ fontWeight: 600 }}>
              Tipo de indicador
            </label>
            <select
              id="ind-type"
              className="input"
              value={indicatorType}
              onChange={(e) => setIndicatorType(e.target.value)}
            >
              <option value="url_domain">URL ou domínio suspeito</option>
              <option value="message_pattern">Padrão de mensagem</option>
              <option value="payment_pattern">Padrão de cobrança / taxa</option>
              <option value="channel_handle">Canal / perfil comercial falso</option>
            </select>

            <label htmlFor="ind-val" style={{ fontWeight: 600 }}>
              Domínio, link ou padrão observado
            </label>
            <input
              id="ind-val"
              className="input"
              type="text"
              minLength={4}
              maxLength={255}
              placeholder="Ex.: https://exemplo-falso.example.com"
              value={reportValue}
              onChange={(e) => setReportValue(e.target.value)}
              required
            />

            <label htmlFor="ind-cat" style={{ fontWeight: 600 }}>
              Categoria
            </label>
            <select
              id="ind-cat"
              className="input"
              value={reportCategory}
              onChange={(e) => setReportCategory(e.target.value as ThreatCategory)}
            >
              {CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <label htmlFor="ind-channel" style={{ fontWeight: 600 }}>
              Canal de abordagem
            </label>
            <input
              id="ind-channel"
              className="input"
              type="text"
              maxLength={80}
              value={reportChannel}
              onChange={(e) => setReportChannel(e.target.value)}
              required
            />

            <label htmlFor="ind-note" style={{ fontWeight: 600 }}>
              Resumo do contexto (evite dados pessoais)
            </label>
            <textarea
              id="ind-note"
              className="input"
              rows={3}
              minLength={10}
              maxLength={600}
              placeholder="Descreva a abordagem utilizada..."
              value={reportNote}
              onChange={(e) => setReportNote(e.target.value)}
              required
            />

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              Registrar ocorrência sanitizada
            </button>
          </form>
        </section>

        <section className="card stack">
          <div className="row">
            <ShieldCheck size={20} aria-hidden="true" />
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
              Campanhas e padrões corroborados
            </h2>
          </div>

          <div className="stack">
            {overview.campaigns.map((camp) => (
              <div key={camp.id} className="alert-box warning stack" style={{ gap: '0.3rem' }}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <strong>{camp.title}</strong>
                  <span className="pill-badge">
                    {STATUS_LABELS[camp.verificationStatus]}
                  </span>
                </div>
                <span style={{ fontSize: '0.9rem' }}>{camp.description}</span>
                <span className="muted" style={{ fontSize: '0.82rem' }}>
                  {camp.categoryLabel} • {camp.indicatorsCount} indicador(es){' '}
                  {camp.isDemo ? '• Cenário demonstrativo' : ''}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="card stack">
        <div className="row">
          <GitMerge size={18} aria-hidden="true" />
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
            Correlações identificadas entre indicadores
          </h2>
        </div>
        {overview.correlations.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>
            Nenhuma correlação visível para o seu nível de acesso no momento.
          </p>
        ) : (
          <div className="stack">
            {overview.correlations.map((rel) => (
              <div key={rel.id} className="alert-box info stack" style={{ gap: '0.25rem' }}>
                <strong>
                  {rel.fromValue} ↔ {rel.toValue} ({rel.relationType})
                </strong>
                <span>{rel.rationale}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {isPrivileged && (
        <section className="card stack">
          <h2 style={{ margin: 0, fontSize: '1.2rem' }}>
            Painel Restrito de Análise e Auditoria ({overview.viewerRole})
          </h2>

          <div className="stack">
            {indicators.map((ind) => (
              <div
                key={ind.id}
                className="alert-box row"
                style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}
              >
                <div style={{ maxWidth: '60ch' }}>
                  <strong>{ind.normalizedValue}</strong>
                  <div className="muted" style={{ fontSize: '0.84rem' }}>
                    {ind.categoryLabel} • {ind.occurrencesCount} ocorrência(s) • {ind.sourceName}
                  </div>
                  <p style={{ margin: '0.25rem 0 0', fontSize: '0.9rem' }}>{ind.summary}</p>
                </div>
                <div className="row">
                  <select
                    aria-label={`Alterar status de ${ind.normalizedValue}`}
                    className="input"
                    value={ind.verificationStatus}
                    onChange={(e) =>
                      void handleStatusChange(ind.id, e.target.value as ThreatVerificationStatus)
                    }
                    disabled={submitting}
                  >
                    {(Object.keys(STATUS_LABELS) as ThreatVerificationStatus[]).map((st) => (
                      <option key={st} value={st}>
                        {STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>

          {indicators.length >= 2 && (
            <form className="stack" onSubmit={(e) => void handleCreateCorrelation(e)}>
              <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Correlacionar indicadores</h3>
              <div className="grid grid-3">
                <select
                  aria-label="Indicador de origem"
                  className="input"
                  value={fromIndId}
                  onChange={(e) => setFromIndId(e.target.value)}
                >
                  {indicators.map((ind) => (
                    <option key={ind.id} value={ind.id}>
                      {ind.normalizedValue}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Indicador de destino"
                  className="input"
                  value={toIndId}
                  onChange={(e) => setToIndId(e.target.value)}
                >
                  {indicators.map((ind) => (
                    <option key={ind.id} value={ind.id}>
                      {ind.normalizedValue}
                    </option>
                  ))}
                </select>
                <input
                  aria-label="Tipo de relação"
                  className="input"
                  value={relationType}
                  onChange={(e) => setRelationType(e.target.value)}
                  required
                />
              </div>
              <input
                aria-label="Justificativa técnica da correlação"
                className="input"
                placeholder="Justificativa técnica da correlação..."
                value={relationRationale}
                onChange={(e) => setRelationRationale(e.target.value)}
                minLength={6}
                required
              />
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                Salvar correlação
              </button>
            </form>
          )}

          <div className="stack">
            <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Auditoria recente de acessos e alterações</h3>
            {auditLogs.slice(0, 8).map((log) => (
              <div key={log.id} className="muted" style={{ fontSize: '0.85rem' }}>
                [{new Date(log.createdAt).toLocaleString('pt-BR')}] {log.actorRole} • {log.action} ({log.targetType})
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
