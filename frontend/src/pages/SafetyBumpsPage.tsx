import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Bot,
  GraduationCap,
  History,
  ImagePlus,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { ErrorState, LoadingState } from '../components/StateFeedback';
import { ApiError, apiRequest } from '../services/api';
import type {
  AgentStatusResponse,
  DemoSafetyScenario,
  SafetyCheckItem,
} from '../types/aura';
import { prepareImageFile, type PreparedImageAttachment } from '../utils/fileImage';

const ATTENTION_LABELS: Record<SafetyCheckItem['attentionLevel'], { label: string; tone: string }> = {
  low: { label: 'Atenção baixa', tone: 'success' },
  moderate: { label: 'Atenção moderada', tone: 'info' },
  high: { label: 'Atenção elevada', tone: 'warning' },
  urgent: { label: 'Prioridade urgente', tone: 'danger' },
};

export function SafetyBumpsPage() {
  const navigate = useNavigate();
  const [agentStatus, setAgentStatus] = useState<AgentStatusResponse | null>(null);
  const [scenarios, setScenarios] = useState<DemoSafetyScenario[]>([]);
  const [history, setHistory] = useState<SafetyCheckItem[]>([]);
  const [latestResult, setLatestResult] = useState<SafetyCheckItem | null>(null);

  const [situationText, setSituationText] = useState('');
  const [selectedScenarioCode, setSelectedScenarioCode] = useState<string | undefined>(undefined);
  const [attachment, setAttachment] = useState<PreparedImageAttachment | null>(null);
  const [allowExternalAi, setAllowExternalAi] = useState(true);

  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [scRes, histRes, statusRes] = await Promise.all([
        apiRequest<{ scenarios: DemoSafetyScenario[] }>('/safety-bumps/scenarios'),
        apiRequest<{ checks: SafetyCheckItem[] }>('/safety-bumps/history'),
        apiRequest<AgentStatusResponse>('/agent/status'),
      ]);
      setScenarios(scRes.scenarios);
      setHistory(histRes.checks);
      setAgentStatus(statusRes);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao carregar Lombadas de Segurança.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    try {
      const prepared = await prepareImageFile(file);
      setAttachment(prepared);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Imagem inválida.');
    }
  };

  const handleAnalyze = async (e: FormEvent) => {
    e.preventDefault();
    if (!situationText.trim() && !attachment) {
      setError('Descreva uma situação ou anexe uma captura de tela.');
      return;
    }

    setAnalyzing(true);
    setError(null);
    try {
      const res = await apiRequest<{ check: SafetyCheckItem }>('/safety-bumps/analyze', {
        method: 'POST',
        body: JSON.stringify({
          ...(situationText.trim() ? { situationText: situationText.trim() } : {}),
          ...(selectedScenarioCode ? { scenarioCode: selectedScenarioCode } : {}),
          ...(agentStatus?.providerMode === 'live' ? { allowExternalAi } : {}),
          ...(attachment
            ? {
                attachment: {
                  fileName: attachment.fileName,
                  mimeType: attachment.mimeType,
                  dataBase64: attachment.dataBase64,
                },
              }
            : {}),
        }),
      });
      setLatestResult(res.check);
      setHistory((prev) => [res.check, ...prev]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao analisar situação.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSelectScenario = (scenario: DemoSafetyScenario) => {
    setSituationText(scenario.sampleText);
    setSelectedScenarioCode(scenario.code);
  };

  if (loading) return <LoadingState label="Carregando Lombadas de Segurança..." />;
  if (error && scenarios.length === 0) {
    return <ErrorState message={error} onRetry={() => void loadData()} />;
  }

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div className="page-header">
        <div>
          <div className="row">
            <span className="pill-badge success">Ferramenta ativa de prevenção</span>
            {agentStatus?.status === 'available' && agentStatus.providerMode === 'live' ? (
              <span className="pill-badge info">
                IA multimodal conectada ({agentStatus.model})
              </span>
            ) : (
              <span className="pill-badge warning">
                Análise indicativa local (modo simulado)
              </span>
            )}
          </div>
          <h1 className="page-title" style={{ marginTop: '0.5rem' }}>
            Lombadas de Segurança
          </h1>
          <p className="page-subtitle">
            Envie um texto ou captura de tela antes de clicar, compartilhar códigos ou fazer Pix. A
            AURA avalia o contexto, explica por que cada sinal merece atenção e recomenda ações
            práticas e Pílulas relacionadas — sem prometer detecção infalível.
          </p>
        </div>
        <Link to="/agent" className="btn btn-outline">
          <Bot size={17} aria-hidden="true" />
          <span>Ir para Agente AURA</span>
        </Link>
      </div>

      {agentStatus?.providerMode === 'live' && agentStatus.status === 'available' && (
        <div className="alert-box info">
          <label className="row" style={{ cursor: 'pointer', justifyContent: 'space-between' }}>
            <span>
              <strong>Consentimento para análise por IA externa:</strong> Autorizo enviar o texto
              (com CPF/e-mail/telefone mascarados) e a captura opcional para o modelo multimodal{' '}
              <code>{agentStatus.model}</code>.
            </span>
            <input
              type="checkbox"
              checked={allowExternalAi}
              onChange={(e) => setAllowExternalAi(e.target.checked)}
            />
          </label>
        </div>
      )}

      {error && (
        <div className="alert-box danger" role="alert">
          {error}
        </div>
      )}

      <section className="card stack">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div className="row">
            <Sparkles size={18} aria-hidden="true" />
            <h2 style={{ margin: 0, fontSize: '1.1rem' }}>
              6 Cenários obrigatórios de demonstração (Simulações)
            </h2>
          </div>
          <span className="pill-badge warning">Simulações fictícias</span>
        </div>

        <div className="row" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
          {scenarios.map((scenario) => (
            <button
              key={scenario.code}
              type="button"
              className={`btn ${selectedScenarioCode === scenario.code ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => handleSelectScenario(scenario)}
            >
              {scenario.title}
            </button>
          ))}
        </div>
      </section>

      <section className="card stack">
        <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Analisar mensagem ou imagem</h2>
        <form className="stack" onSubmit={(e) => void handleAnalyze(e)}>
          <label htmlFor="safety-situation-text" style={{ fontWeight: 600 }}>
            Descreva a mensagem recebida, o pedido e o contexto
          </label>
          <textarea
            id="safety-situation-text"
            className="input"
            rows={4}
            maxLength={2000}
            placeholder="Cole ou descreva a mensagem recebida, quem enviou e se há urgência ou pedido de segredo..."
            value={situationText}
            onChange={(e) => {
              setSituationText(e.target.value);
              setSelectedScenarioCode(undefined);
            }}
          />

          <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <label className="btn btn-outline" style={{ cursor: 'pointer' }}>
              <ImagePlus size={16} aria-hidden="true" />
              <span>Anexar captura (PNG, JPEG ou WebP até 2 MB)</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(e) => void handleFileChange(e)}
              />
            </label>

            <button type="submit" className="btn btn-primary" disabled={analyzing}>
              <ShieldCheck size={17} aria-hidden="true" />
              <span>
                {analyzing
                  ? attachment
                    ? 'Analisando imagem e contexto...'
                    : 'Analisando contexto...'
                  : 'Analisar situação'}
              </span>
            </button>
          </div>

          {attachment && (
            <div className="alert-box info row" style={{ justifyContent: 'space-between' }}>
              <div className="row">
                <img
                  src={attachment.previewUrl}
                  alt="Prévia da imagem anexada"
                  style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '6px' }}
                />
                <span>
                  {attachment.fileName} ({(attachment.sizeBytes / 1024).toFixed(1)} KB)
                </span>
              </div>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setAttachment(null)}
                aria-label="Remover imagem"
              >
                <X size={15} />
              </button>
            </div>
          )}
        </form>
      </section>

      {latestResult && (
        <section className="card stack" aria-live="polite">
          <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <div className="row">
              <ShieldAlert size={20} aria-hidden="true" />
              <h2 style={{ margin: 0, fontSize: '1.2rem' }}>Resultado da Análise</h2>
            </div>
            <div className="row">
              <span className={`pill-badge ${ATTENTION_LABELS[latestResult.attentionLevel].tone}`}>
                {ATTENTION_LABELS[latestResult.attentionLevel].label}
              </span>
              {latestResult.analysisMode === 'live_ai' && (
                <span className="pill-badge info">
                  IA multimodal ({latestResult.model})
                </span>
              )}
              {latestResult.analysisMode === 'local_fallback' && (
                <span className="pill-badge warning">Fallback local seguro</span>
              )}
              {latestResult.behavioralRecorded && (
                <span className="pill-badge info">Integrado à Inteligência Comportamental</span>
              )}
            </div>
          </div>

          {latestResult.fallbackNotice && (
            <div className="alert-box warning">{latestResult.fallbackNotice}</div>
          )}

          {latestResult.aiSummary && (
            <div className="alert-box info stack" style={{ gap: '0.35rem' }}>
              <strong>Leitura contextual da IA ({latestResult.model}):</strong>
              <span>{latestResult.aiSummary}</span>
              {latestResult.imageInterpretation && (
                <span className="muted" style={{ fontSize: '0.9rem' }}>
                  <strong>Leitura da imagem anexada:</strong> {latestResult.imageInterpretation}
                </span>
              )}
            </div>
          )}

          {latestResult.detectedCategories && latestResult.detectedCategories.length > 0 && (
            <div className="stack" style={{ gap: '0.4rem' }}>
              <strong>Categorias identificadas:</strong>
              <div className="row" style={{ flexWrap: 'wrap' }}>
                {latestResult.detectedCategories.map((cat) => (
                  <span key={cat.code} className="pill-badge info">
                    {cat.label}
                  </span>
                ))}
              </div>
            </div>
          )}

          {latestResult.signals.length === 0 ? (
            <div className="alert-box info">
              Nenhum padrão crítico combinado identificado no texto atual, mas siga as boas práticas
              preventivas abaixo e descreva mais detalhes se desejar.
            </div>
          ) : (
            <div className="stack">
              <strong>Sinais identificados e por que merecem atenção:</strong>
              {latestResult.signals.map((sig) => (
                <div key={sig.code} className="alert-box warning stack" style={{ gap: '0.25rem' }}>
                  <strong>{sig.label}</strong>
                  <span>{sig.whyItMatters}</span>
                </div>
              ))}
            </div>
          )}

          {latestResult.matchedThreatPatterns.length > 0 && (
            <div className="alert-box danger stack" style={{ gap: '0.35rem' }}>
              <strong>Padrão corroborado na base de ameaças:</strong>
              {latestResult.matchedThreatPatterns.map((t) => (
                <span key={t.indicatorId}>{t.summary}</span>
              ))}
            </div>
          )}

          <div className="stack" style={{ gap: '0.4rem' }}>
            <strong>Ações práticas recomendadas:</strong>
            <ul style={{ margin: 0, paddingLeft: '1.25rem' }}>
              {latestResult.practicalActions.map((act) => (
                <li key={act}>{act}</li>
              ))}
            </ul>
          </div>

          {latestResult.recommendedPills.length > 0 && (
            <div className="stack" style={{ gap: '0.5rem' }}>
              <strong>Pílulas do Conhecimento relacionadas:</strong>
              <div className="row" style={{ flexWrap: 'wrap' }}>
                {latestResult.recommendedPills.map((pill) => (
                  <Link key={pill.id} to={`/pills/${pill.id}`} className="btn btn-secondary">
                    <BookOpen size={15} aria-hidden="true" />
                    <span>{pill.title}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {latestResult.recommendedTracks && latestResult.recommendedTracks.length > 0 && (
            <div className="stack" style={{ gap: '0.5rem' }}>
              <strong>Trilhas de Aprendizado recomendadas:</strong>
              <div className="row" style={{ flexWrap: 'wrap' }}>
                {latestResult.recommendedTracks.map((track) => (
                  <Link
                    key={track.id}
                    to={`/trilhas/${track.slug}`}
                    className="btn btn-secondary"
                  >
                    <GraduationCap size={15} aria-hidden="true" />
                    <span>{track.title}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="alert-box">{latestResult.limitationsNotice}</div>

          <div className="row" style={{ justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            {(latestResult.recommendProtectionCenter ||
              latestResult.attentionLevel === 'high' ||
              latestResult.attentionLevel === 'urgent') && (
              <Link to="/modules/protection-center" className="btn btn-danger">
                Abrir Central de Proteção
              </Link>
            )}
            <button
              type="button"
              className="btn btn-primary"
              onClick={() =>
                navigate('/agent', {
                  state: {
                    prefillSituation: situationText.trim() || latestResult.situationPreview,
                  },
                })
              }
            >
              <Bot size={16} aria-hidden="true" />
              <span>Continuar análise na Mentoria AURA</span>
            </button>
          </div>
        </section>
      )}

      <section className="card stack">
        <div className="row">
          <History size={18} aria-hidden="true" />
          <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Suas análises recentes</h2>
        </div>
        {history.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>
            Nenhuma análise registrada ainda.
          </p>
        ) : (
          <div className="stack">
            {history.slice(0, 6).map((item) => (
              <div key={item.id} className="alert-box row" style={{ justifyContent: 'space-between' }}>
                <div>
                  <span className={`pill-badge ${ATTENTION_LABELS[item.attentionLevel].tone}`}>
                    {ATTENTION_LABELS[item.attentionLevel].label}
                  </span>
                  <div style={{ marginTop: '0.35rem', fontWeight: 500 }}>{item.situationPreview}</div>
                </div>
                <span className="muted" style={{ fontSize: '0.82rem' }}>
                  {new Date(item.createdAt).toLocaleString('pt-BR')}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
