import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Archive,
  BookOpen,
  Bot,
  GraduationCap,
  ImagePlus,
  Plus,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from '../components/StateFeedback';
import { ApiError, apiRequest } from '../services/api';
import type {
  AgentConversationSummary,
  AgentMessageItem,
  AgentStatusResponse,
  DemoSafetyScenario,
} from '../types/aura';
import { prepareImageFile, type PreparedImageAttachment } from '../utils/fileImage';

export function AgentPage() {
  const location = useLocation();
  const routeState = (location.state as { prefillSituation?: string } | null) ?? null;

  const [agentStatus, setAgentStatus] = useState<AgentStatusResponse | null>(null);
  const [scenarios, setScenarios] = useState<DemoSafetyScenario[]>([]);
  const [conversations, setConversations] = useState<AgentConversationSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedConv, setSelectedConv] = useState<AgentConversationSummary | null>(null);
  const [messages, setMessages] = useState<AgentMessageItem[]>([]);
  const [newTitle, setNewTitle] = useState('');
  const [messageInput, setMessageInput] = useState(routeState?.prefillSituation ?? '');
  const [attachment, setAttachment] = useState<PreparedImageAttachment | null>(null);
  const [allowExternalAi, setAllowExternalAi] = useState(true);

  const [loadingList, setLoadingList] = useState(true);
  const [loadingConv, setLoadingConv] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoNotice, setInfoNotice] = useState<string | null>(
    routeState?.prefillSituation
      ? 'Situação trazida das Lombadas de Segurança. Inicie ou selecione uma conversa e envie para aprofundar com o Agente AURA.'
      : null
  );

  const loadConversationsAndMeta = useCallback(async () => {
    setLoadingList(true);
    setError(null);
    try {
      const [convRes, statusRes, scenariosRes] = await Promise.all([
        apiRequest<{ conversations: AgentConversationSummary[] }>('/agent/conversations'),
        apiRequest<AgentStatusResponse>('/agent/status'),
        apiRequest<{ scenarios: DemoSafetyScenario[] }>('/agent/scenarios'),
      ]);
      setConversations(convRes.conversations);
      setAgentStatus(statusRes);
      setScenarios(scenariosRes.scenarios);
      if (convRes.conversations.length > 0 && !selectedId) {
        setSelectedId(convRes.conversations[0]!.id);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao carregar o Agente AURA.');
    } finally {
      setLoadingList(false);
    }
  }, [selectedId]);

  const loadConversationDetail = useCallback(async (convId: string) => {
    setLoadingConv(true);
    setError(null);
    try {
      const res = await apiRequest<{
        conversation: AgentConversationSummary;
        messages: AgentMessageItem[];
      }>(`/agent/conversations/${convId}`);
      setSelectedConv(res.conversation);
      setMessages(res.messages);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao carregar mensagens.');
    } finally {
      setLoadingConv(false);
    }
  }, []);

  useEffect(() => {
    void loadConversationsAndMeta();
  }, [loadConversationsAndMeta]);

  useEffect(() => {
    if (selectedId) {
      void loadConversationDetail(selectedId);
    } else {
      setSelectedConv(null);
      setMessages([]);
    }
  }, [selectedId, loadConversationDetail]);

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

  const handleCreateConversation = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await apiRequest<{ conversation: AgentConversationSummary }>(
        '/agent/conversations',
        {
          method: 'POST',
          body: JSON.stringify(newTitle.trim() ? { title: newTitle.trim() } : {}),
        }
      );
      setNewTitle('');
      setConversations((prev) => [res.conversation, ...prev]);
      setSelectedId(res.conversation.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Não foi possível criar a conversa.');
    }
  };

  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim()) return;

    setSending(true);
    setError(null);
    setInfoNotice(null);
    try {
      let targetConversationId = selectedId;
      if (!targetConversationId) {
        const created = await apiRequest<{ conversation: AgentConversationSummary }>(
          '/agent/conversations',
          {
            method: 'POST',
            body: JSON.stringify({ title: 'Análise com Agente AURA' }),
          }
        );
        targetConversationId = created.conversation.id;
        setConversations((prev) => [created.conversation, ...prev]);
        setSelectedId(targetConversationId);
        setSelectedConv(created.conversation);
      }

      const payload: {
        content: string;
        attachment?: { fileName: string; mimeType: string; dataBase64: string };
        allowExternalAi?: boolean;
      } = {
        content: messageInput.trim(),
        ...(agentStatus?.providerMode === 'live' ? { allowExternalAi } : {}),
      };

      if (attachment) {
        payload.attachment = {
          fileName: attachment.fileName,
          mimeType: attachment.mimeType,
          dataBase64: attachment.dataBase64,
        };
      }

      const res = await apiRequest<{
        conversation: AgentConversationSummary;
        userMessage: AgentMessageItem;
        assistantMessage: AgentMessageItem;
      }>(`/agent/conversations/${targetConversationId}/messages`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      setMessageInput('');
      setAttachment(null);
      setSelectedConv(res.conversation);
      setMessages((prev) => [...prev, res.userMessage, res.assistantMessage]);
      setConversations((prev) =>
        prev.map((c) => (c.id === res.conversation.id ? res.conversation : c))
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao enviar mensagem.');
    } finally {
      setSending(false);
    }
  };

  const handleArchiveConversation = async () => {
    if (!selectedId) return;
    setError(null);
    try {
      const res = await apiRequest<{ conversation: AgentConversationSummary }>(
        `/agent/conversations/${selectedId}/archive`,
        { method: 'PATCH' }
      );
      setSelectedConv(res.conversation);
      setConversations((prev) =>
        prev.map((c) => (c.id === res.conversation.id ? res.conversation : c))
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao arquivar conversa.');
    }
  };

  const handleDeleteConversation = async () => {
    if (!selectedId) return;
    setError(null);
    try {
      await apiRequest(`/agent/conversations/${selectedId}`, { method: 'DELETE' });
      const remaining = conversations.filter((c) => c.id !== selectedId);
      setConversations(remaining);
      setSelectedId(remaining[0]?.id ?? null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao excluir conversa.');
    }
  };

  const handleUseScenario = (sampleText: string) => {
    setMessageInput(sampleText);
    setInfoNotice('Cenário fictício de demonstração preenchido. Clique em "Enviar" para analisar.');
  };

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div className="page-header">
        <div>
          <div className="row">
            <Bot size={24} aria-hidden="true" />
            <h1 className="page-title">Mentoria AURA (Agente de Orientação)</h1>
            {agentStatus?.status === 'available' && agentStatus.providerMode === 'live' ? (
              <span className="pill-badge success">
                IA real ativa ({agentStatus.providerName} • {agentStatus.model})
              </span>
            ) : agentStatus?.status === 'unavailable' ? (
              <span className="pill-badge danger">
                IA externa sem credencial configurada
              </span>
            ) : (
              <span className="pill-badge warning">Modo demonstrativo local (simulado)</span>
            )}
          </div>
          <p className="page-subtitle">
            Assistente contextual de acolhimento e segurança. Analisa sinais de risco, explica o
            motivo da sinalização, recomenda Pílulas do Conhecimento e respeita seu consentimento na
            Inteligência Comportamental. Em risco físico imediato, ligue 190 ou 180.
          </p>
        </div>
        <Link to="/modules/safety-bumps" className="btn btn-outline">
          Abrir Lombadas de Segurança
        </Link>
      </div>

      {agentStatus?.providerMode === 'live' && agentStatus.status === 'available' && (
        <div className="alert-box info stack" style={{ gap: '0.4rem' }}>
          <label className="row" style={{ cursor: 'pointer', justifyContent: 'space-between' }}>
            <span>
              <strong>Consentimento para IA externa:</strong> Autorizo enviar este relato (com CPF,
              e-mail e telefone mascarados automaticamente) e captura opcional ao modelo{' '}
              <code>{agentStatus.model}</code> para análise contextual. Relatos não são enviados
              para treinamento pela AURA.
            </span>
            <input
              type="checkbox"
              checked={allowExternalAi}
              onChange={(e) => setAllowExternalAi(e.target.checked)}
            />
          </label>
          {!allowExternalAi && (
            <span className="muted" style={{ fontSize: '0.85rem' }}>
              Consentimento desmarcado: suas mensagens serão analisadas apenas localmente (modo
              simulado), sem envio ao provedor externo.
            </span>
          )}
        </div>
      )}

      {agentStatus?.simulationNotice && (
        <div className="alert-box warning" role="note">
          <strong>Transparência do provedor:</strong> {agentStatus.simulationNotice} Nenhuma
          chave externa é exposta ao navegador e análises simuladas não afirmam que alguém é
          criminoso ou agressor.
        </div>
      )}

      {infoNotice && (
        <div className="alert-box info" role="status">
          {infoNotice}
        </div>
      )}

      {error && (
        <div className="alert-box danger" role="alert">
          {error}
        </div>
      )}

      {scenarios.length > 0 && (
        <section className="card stack" style={{ gap: '0.75rem' }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div className="row">
              <Sparkles size={18} aria-hidden="true" />
              <h2 style={{ margin: 0, fontSize: '1.05rem' }}>
                Cenários fictícios de demonstração para testar agora
              </h2>
            </div>
            <span className="pill-badge info">Dados demonstrativos</span>
          </div>
          <div className="row" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
            {scenarios.map((sc) => (
              <button
                key={sc.code}
                type="button"
                className="btn btn-outline"
                onClick={() => handleUseScenario(sc.sampleText)}
              >
                {sc.title}
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="split-layout">
        <aside className="card stack">
          <form className="stack" onSubmit={(e) => void handleCreateConversation(e)}>
            <label htmlFor="new-conv-title" style={{ fontWeight: 600, fontSize: '0.9rem' }}>
              Nova conversa
            </label>
            <input
              id="new-conv-title"
              className="input"
              type="text"
              placeholder="Assunto opcional..."
              maxLength={120}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
            />
            <button type="submit" className="btn btn-primary">
              <Plus size={17} aria-hidden="true" />
              <span>Iniciar conversa</span>
            </button>
          </form>

          <hr style={{ border: 0, borderTop: '1px solid var(--aura-border)', width: '100%' }} />

          {loadingList ? (
            <LoadingState label="Carregando conversas..." />
          ) : conversations.length === 0 ? (
            <p className="muted" style={{ margin: 0, fontSize: '0.9rem' }}>
              Nenhuma conversa criada ainda. Você pode criar uma ou enviar a mensagem ao lado
              diretamente.
            </p>
          ) : (
            <div className="stack" style={{ gap: '0.5rem' }}>
              {conversations.map((conv) => (
                <button
                  key={conv.id}
                  type="button"
                  className={`btn ${selectedId === conv.id ? 'btn-primary' : 'btn-outline'}`}
                  style={{ justifyContent: 'space-between', textAlign: 'left' }}
                  onClick={() => setSelectedId(conv.id)}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{conv.title}</span>
                  <span className="pill-badge">
                    {conv.status === 'closed' ? 'Arquivada' : conv.messagesCount}
                  </span>
                </button>
              ))}
            </div>
          )}
        </aside>

        <section
          className="card stack"
          style={{ justifyContent: 'space-between', minHeight: '500px' }}
        >
          {selectedId && loadingConv ? (
            <LoadingState label="Carregando histórico..." />
          ) : selectedId && !selectedConv ? (
            <ErrorState
              message="Conversa não encontrada."
              onRetry={() => void loadConversationsAndMeta()}
            />
          ) : (
            <>
              {selectedConv ? (
                <div
                  className="row"
                  style={{
                    justifyContent: 'space-between',
                    borderBottom: '1px solid var(--aura-border)',
                    paddingBottom: '0.75rem',
                  }}
                >
                  <div>
                    <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{selectedConv.title}</h2>
                    <span className="muted" style={{ fontSize: '0.84rem' }}>
                      Status: {selectedConv.status === 'active' ? 'Ativa' : 'Arquivada'}
                    </span>
                  </div>
                  <div className="row">
                    {selectedConv.status === 'active' && (
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => void handleArchiveConversation()}
                      >
                        <Archive size={15} aria-hidden="true" />
                        <span>Arquivar</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => void handleDeleteConversation()}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                      <span>Excluir</span>
                    </button>
                  </div>
                </div>
              ) : (
                <EmptyState
                  title="Pronta para ouvir e analisar com você"
                  description="Escreva abaixo ou escolha um cenário demonstrativo. Se ainda não existir conversa ativa, uma será criada automaticamente ao enviar."
                />
              )}

              <div
                className="stack"
                style={{ flex: 1, maxHeight: '460px', overflowY: 'auto', padding: '0.5rem 0' }}
              >
                {selectedConv && messages.length === 0 ? (
                  <p className="muted">
                    Descreva a situação ou anexe uma captura de tela (PNG, JPEG ou WebP até 2 MB).
                  </p>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`alert-box ${
                        msg.urgencyLevel === 'urgent'
                          ? 'danger'
                          : msg.role === 'assistant'
                            ? ''
                            : 'info'
                      } stack`}
                      style={{
                        gap: '0.55rem',
                        alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                        maxWidth: '92%',
                      }}
                    >
                      <div className="row" style={{ justifyContent: 'space-between' }}>
                        <strong>{msg.role === 'user' ? 'Você' : 'Agente AURA'}</strong>
                        <div className="row">
                          {msg.urgencyLevel === 'urgent' && (
                            <span className="pill-badge danger">
                              <ShieldAlert size={13} /> Prioridade urgente
                            </span>
                          )}
                          {msg.metadata?.behavioralRecorded && (
                            <span className="pill-badge info">
                              Registrado na Inteligência Comportamental
                            </span>
                          )}
                        </div>
                      </div>

                      <p style={{ margin: 0, whiteSpace: 'pre-line' }}>{msg.content}</p>

                      {msg.metadata?.situationAnalysis?.detectedCategories &&
                        msg.metadata.situationAnalysis.detectedCategories.length > 0 && (
                          <div className="row" style={{ flexWrap: 'wrap', gap: '0.35rem' }}>
                            {msg.metadata.situationAnalysis.detectedCategories.map((cat) => (
                              <span key={cat.code} className="pill-badge info">
                                {cat.label}
                              </span>
                            ))}
                          </div>
                        )}

                      {msg.metadata?.identifiedSignals &&
                        msg.metadata.identifiedSignals.length > 0 && (
                          <div className="stack" style={{ gap: '0.35rem', marginTop: '0.25rem' }}>
                            <strong style={{ fontSize: '0.88rem' }}>
                              Sinais identificados e explicação:
                            </strong>
                            {msg.metadata.identifiedSignals.map((sig) => (
                              <div key={sig.code} className="signal-callout">
                                <strong>{sig.label}:</strong> {sig.whyItMatters}
                              </div>
                            ))}
                          </div>
                        )}

                      {msg.metadata?.matchedThreatPatterns &&
                        msg.metadata.matchedThreatPatterns.length > 0 && (
                          <div className="alert-box warning" style={{ padding: '0.5rem 0.7rem' }}>
                            <strong>Base autorizada de ameaças:</strong>{' '}
                            {msg.metadata.matchedThreatPatterns.map((t) => t.summary).join(' ')}
                          </div>
                        )}

                      {msg.metadata?.recommendedPills &&
                        msg.metadata.recommendedPills.length > 0 && (
                          <div className="row" style={{ flexWrap: 'wrap', gap: '0.4rem' }}>
                            {msg.metadata.recommendedPills.map((pill) => (
                              <Link
                                key={pill.id}
                                to={`/pills/${pill.id}`}
                                className="btn btn-secondary"
                              >
                                <BookOpen size={14} aria-hidden="true" />
                                <span>Pílula: {pill.title}</span>
                              </Link>
                            ))}
                          </div>
                        )}

                      {msg.metadata?.recommendedTracks &&
                        msg.metadata.recommendedTracks.length > 0 && (
                          <div className="row" style={{ flexWrap: 'wrap', gap: '0.4rem' }}>
                            {msg.metadata.recommendedTracks.map((track) => (
                              <Link
                                key={track.id}
                                to={`/trilhas/${track.slug}`}
                                className="btn btn-secondary"
                              >
                                <GraduationCap size={14} aria-hidden="true" />
                                <span>Trilha: {track.title}</span>
                              </Link>
                            ))}
                          </div>
                        )}

                      {(msg.metadata?.situationAnalysis?.recommendProtectionCenter ||
                        msg.urgencyLevel === 'urgent') && (
                        <div className="row">
                          <Link to="/modules/protection-center" className="btn btn-danger">
                            Encaminhar para Central de Proteção
                          </Link>
                        </div>
                      )}

                      {msg.metadata?.externalAiSkippedByConsent && (
                        <span className="pill-badge info">
                          Analisado localmente sem envio externo (por sua escolha)
                        </span>
                      )}

                      {msg.metadata?.sourcesUsed && msg.metadata.sourcesUsed.length > 0 && (
                        <span className="muted" style={{ fontSize: '0.78rem' }}>
                          Fontes consultadas: {msg.metadata.sourcesUsed.join(' • ')}
                        </span>
                      )}

                      {msg.metadata?.isSimulated && (
                        <span className="muted" style={{ fontSize: '0.78rem' }}>
                          {msg.metadata.simulationNotice}
                        </span>
                      )}
                    </div>
                  ))
                )}
              </div>

              {!selectedConv || selectedConv.status === 'active' ? (
                <form className="stack" style={{ gap: '0.6rem' }} onSubmit={(e) => void handleSendMessage(e)}>
                  {attachment && (
                    <div className="alert-box info row" style={{ justifyContent: 'space-between' }}>
                      <div className="row">
                        <img
                          src={attachment.previewUrl}
                          alt="Prévia da captura selecionada"
                          style={{
                            width: '44px',
                            height: '44px',
                            objectFit: 'cover',
                            borderRadius: '6px',
                          }}
                        />
                        <span>
                          <strong>{attachment.fileName}</strong> (
                          {(attachment.sizeBytes / 1024).toFixed(1)} KB)
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => setAttachment(null)}
                        aria-label="Remover captura selecionada"
                      >
                        <X size={15} />
                      </button>
                    </div>
                  )}

                  <div className="row">
                    <label htmlFor="agent-msg-input" className="sr-only">
                      Mensagem para o Agente AURA
                    </label>
                    <input
                      id="agent-msg-input"
                      className="input"
                      style={{ flex: 1 }}
                      type="text"
                      maxLength={2000}
                      placeholder="Descreva a mensagem recebida, situação ou dúvida..."
                      value={messageInput}
                      onChange={(e) => setMessageInput(e.target.value)}
                      disabled={sending}
                      required
                    />
                    <label className="btn btn-outline" style={{ cursor: 'pointer' }}>
                      <ImagePlus size={16} aria-hidden="true" />
                      <span>Capturas</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        onChange={(e) => void handleFileChange(e)}
                        disabled={sending}
                      />
                    </label>
                    <button type="submit" className="btn btn-primary" disabled={sending}>
                      <Send size={16} aria-hidden="true" />
                      <span>
                        {sending
                          ? attachment
                            ? 'Analisando imagem e contexto...'
                            : 'Analisando...'
                          : 'Enviar'}
                      </span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="alert-box">
                  Esta conversa foi arquivada. Crie uma nova conversa à esquerda para continuar.
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
