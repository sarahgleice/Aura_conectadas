import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Edit3,
  MessageCircle,
  MessageSquarePlus,
  Search,
  Shield,
  Trash2,
} from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from '../components/StateFeedback';
import { ApiError, apiRequest } from '../services/api';
import type { ForumCategory, ForumPostItem } from '../types/aura';

const FORUM_CATEGORIES: Array<{ value: ForumCategory; label: string }> = [
  { value: 'duvidas_seguranca', label: 'Dúvidas de Segurança' },
  { value: 'troca_experiencias', label: 'Troca de Experiências' },
  { value: 'apoio_emocional', label: 'Acolhimento e Apoio' },
  { value: 'privacidade', label: 'Privacidade e Contas' },
  { value: 'direitos_digitais', label: 'Direitos Digitais' },
  { value: 'acessibilidade', label: 'Acessibilidade e Tecnologia' },
];

interface ForumActivityResponse {
  myPosts: ForumPostItem[];
  myCommentsCount: number;
  myReports: Array<{ id: string; reason: string; status: string; createdAt: string }>;
  moderationEvents: Array<{
    id: string;
    targetType: string;
    triggerCode: string;
    actionTaken: string;
    reason: string;
    contested: boolean;
    contestMessage: string | null;
    contestedAt: string | null;
    createdAt: string;
  }>;
}

export function SupportForumPage() {
  const [activeTab, setActiveTab] = useState<'feed' | 'my_activity'>('feed');
  const [anonymityNotice, setAnonymityNotice] = useState('');
  const [posts, setPosts] = useState<ForumPostItem[]>([]);
  const [activity, setActivity] = useState<ForumActivityResponse | null>(null);

  const [categoryFilter, setCategoryFilter] = useState('');
  const [search, setSearch] = useState('');

  const [newCategory, setNewCategory] = useState<ForumCategory>('duvidas_seguranca');
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');

  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');

  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [reportingPostId, setReportingPostId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('Exposição de dados ou conteúdo inadequado');
  const [contestInputs, setContestInputs] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadFeedAndActivity = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (categoryFilter) params.set('category', categoryFilter);
      if (search.trim()) params.set('search', search.trim());
      const q = params.toString() ? `?${params.toString()}` : '';

      const [feedRes, actRes] = await Promise.all([
        apiRequest<{ anonymityNotice: string; posts: ForumPostItem[] }>(`/forum/posts${q}`),
        apiRequest<ForumActivityResponse>('/forum/my-activity'),
      ]);
      setAnonymityNotice(feedRes.anonymityNotice);
      setPosts(feedRes.posts);
      setActivity(actRes);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao carregar Fórum de Apoio.');
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, search]);

  useEffect(() => {
    void loadFeedAndActivity();
  }, [loadFeedAndActivity]);

  const handleCreatePost = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    try {
      await apiRequest('/forum/posts', {
        method: 'POST',
        body: JSON.stringify({
          category: newCategory,
          title: newTitle.trim(),
          content: newContent.trim(),
        }),
      });
      setNewTitle('');
      setNewContent('');
      setFeedback('Publicação criada usando somente seu avatar.');
      await loadFeedAndActivity();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao criar publicação.');
      await loadFeedAndActivity(); // Atualiza trilha caso proteção automática tenha registrado evento
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (postId: string) => {
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    try {
      await apiRequest(`/forum/posts/${postId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: editTitle.trim(),
          content: editContent.trim(),
        }),
      });
      setEditingPostId(null);
      setFeedback('Publicação atualizada.');
      await loadFeedAndActivity();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao editar publicação.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePost = async (postId: string) => {
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    try {
      await apiRequest(`/forum/posts/${postId}`, { method: 'DELETE' });
      setFeedback('Publicação excluída.');
      await loadFeedAndActivity();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao excluir publicação.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddComment = async (e: FormEvent, postId: string) => {
    e.preventDefault();
    const content = (commentInputs[postId] ?? '').trim();
    if (!content) return;
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    try {
      await apiRequest(`/forum/posts/${postId}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content }),
      });
      setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
      await loadFeedAndActivity();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao publicar comentário.');
      await loadFeedAndActivity();
    } finally {
      setSubmitting(false);
    }
  };

  const handleReportPost = async (postId: string) => {
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await apiRequest<{ message: string }>('/forum/reports', {
        method: 'POST',
        body: JSON.stringify({
          postId,
          reason: reportReason,
        }),
      });
      setReportingPostId(null);
      setFeedback(res.message);
      await loadFeedAndActivity();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao enviar denúncia.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleContestModeration = async (eventId: string) => {
    const contestMessage = (contestInputs[eventId] ?? '').trim();
    if (contestMessage.length < 8) {
      setError('Explique sua contestação com ao menos 8 caracteres.');
      return;
    }
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await apiRequest<{ message: string }>(`/forum/moderation/${eventId}/contest`, {
        method: 'POST',
        body: JSON.stringify({ contestMessage }),
      });
      setContestInputs((prev) => ({ ...prev, [eventId]: '' }));
      setFeedback(res.message);
      await loadFeedAndActivity();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao enviar contestação.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div className="page-header">
        <div>
          <div className="row">
            <MessageCircle size={24} aria-hidden="true" />
            <h1 className="page-title">Fórum de Apoio</h1>
            <span className="pill-badge success">Identificação apenas por avatar</span>
          </div>
          <p className="page-subtitle">
            {anonymityNotice ||
              'Comunidade anônima por avatar com proteção automática contra doxxing, exposição de dados pessoais e assédio.'}
          </p>
        </div>

        <div className="row">
          <button
            type="button"
            className={`btn ${activeTab === 'feed' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setActiveTab('feed')}
          >
            Feed da Comunidade
          </button>
          <button
            type="button"
            className={`btn ${activeTab === 'my_activity' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setActiveTab('my_activity')}
          >
            Minhas interações e moderação
          </button>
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

      {activeTab === 'feed' ? (
        <>
          <section className="card stack">
            <div className="row">
              <MessageSquarePlus size={19} aria-hidden="true" />
              <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Nova publicação</h2>
            </div>
            <form className="stack" onSubmit={(e) => void handleCreatePost(e)}>
              <div className="grid grid-2">
                <select
                  aria-label="Categoria da publicação"
                  className="input"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as ForumCategory)}
                >
                  {FORUM_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <input
                  aria-label="Título da publicação"
                  className="input"
                  type="text"
                  minLength={5}
                  maxLength={140}
                  placeholder="Título da sua dúvida ou troca..."
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  required
                />
              </div>
              <textarea
                aria-label="Conteúdo da publicação"
                className="input"
                rows={3}
                minLength={10}
                maxLength={2000}
                placeholder="Compartilhe com segurança usando apenas seu avatar (não informe CPF, telefone ou e-mail)..."
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                required
              />
              <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <span className="muted" style={{ fontSize: '0.84rem' }}>
                  <Shield size={14} style={{ verticalAlign: 'middle' }} /> Proteção automática ativa
                  contra exposição de dados pessoais e assédio.
                </span>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  Publicar como meu avatar
                </button>
              </div>
            </form>
          </section>

          <section className="card">
            <div className="grid grid-2">
              <div className="row">
                <Search size={17} aria-hidden="true" />
                <input
                  aria-label="Buscar no fórum"
                  className="input"
                  style={{ flex: 1 }}
                  type="search"
                  placeholder="Buscar publicações..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <select
                aria-label="Filtrar categoria do fórum"
                className="input"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="">Todas as categorias</option>
                {FORUM_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </section>

          {loading ? (
            <LoadingState label="Carregando publicações..." />
          ) : error && posts.length === 0 ? (
            <ErrorState message={error} onRetry={() => void loadFeedAndActivity()} />
          ) : posts.length === 0 ? (
            <EmptyState
              title="Nenhuma publicação encontrada"
              description="Crie a primeira publicação na categoria selecionada."
            />
          ) : (
            <div className="stack">
              {posts.map((post) => (
                <article key={post.id} className="card stack">
                  <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                    <div className="row">
                      <span className="pill-badge">{post.categoryLabel}</span>
                      <strong>@{post.authorAvatar}</strong>
                      {post.isDemo && <span className="pill-badge warning">Demonstração</span>}
                    </div>
                    <div className="row">
                      {post.isMine && (
                        <>
                          <button
                            type="button"
                            className="btn btn-outline"
                            onClick={() => {
                              setEditingPostId(post.id);
                              setEditTitle(post.title);
                              setEditContent(post.content);
                            }}
                          >
                            <Edit3 size={14} aria-hidden="true" />
                            <span>Editar</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger"
                            onClick={() => void handleDeletePost(post.id)}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                            <span>Excluir</span>
                          </button>
                        </>
                      )}
                      {!post.isMine && (
                        <button
                          type="button"
                          className="btn btn-outline"
                          onClick={() =>
                            setReportingPostId(reportingPostId === post.id ? null : post.id)
                          }
                        >
                          <AlertTriangle size={14} aria-hidden="true" />
                          <span>Denunciar</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {editingPostId === post.id ? (
                    <div className="stack">
                      <input
                        aria-label="Editar título da publicação"
                        className="input"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                      />
                      <textarea
                        aria-label="Editar conteúdo da publicação"
                        className="input"
                        rows={3}
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                      />
                      <div className="row">
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => void handleSaveEdit(post.id)}
                        >
                          Salvar alteração
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline"
                          onClick={() => setEditingPostId(null)}
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{post.title}</h2>
                      <p style={{ margin: 0 }}>{post.content}</p>
                    </>
                  )}

                  {reportingPostId === post.id && (
                    <div className="alert-box warning stack" style={{ gap: '0.5rem' }}>
                      <strong>Denunciar publicação</strong>
                      <input
                        aria-label="Motivo da denúncia"
                        className="input"
                        value={reportReason}
                        onChange={(e) => setReportReason(e.target.value)}
                      />
                      <div className="row">
                        <button
                          type="button"
                          className="btn btn-danger"
                          onClick={() => void handleReportPost(post.id)}
                        >
                          Confirmar denúncia
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline"
                          onClick={() => setReportingPostId(null)}
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="stack" style={{ gap: '0.5rem', paddingTop: '0.5rem' }}>
                    <strong style={{ fontSize: '0.9rem' }}>
                      Comentários ({post.commentsCount})
                    </strong>
                    {post.comments.map((c) => (
                      <div key={c.id} className="alert-box" style={{ padding: '0.55rem 0.75rem' }}>
                        <strong>@{c.authorAvatar}:</strong> {c.content}
                      </div>
                    ))}
                    <form className="row" onSubmit={(e) => void handleAddComment(e, post.id)}>
                      <input
                        aria-label={`Comentar na publicação ${post.title}`}
                        className="input"
                        style={{ flex: 1 }}
                        placeholder="Escreva um comentário acolhedor e seguro..."
                        value={commentInputs[post.id] ?? ''}
                        onChange={(e) =>
                          setCommentInputs((prev) => ({ ...prev, [post.id]: e.target.value }))
                        }
                        minLength={3}
                        required
                      />
                      <button type="submit" className="btn btn-secondary" disabled={submitting}>
                        Comentar
                      </button>
                    </form>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="stack">
          <section className="card stack">
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Resumo das suas interações</h2>
            <p style={{ margin: 0 }}>
              Publicações criadas: <strong>{activity?.myPosts.length ?? 0}</strong> • Comentários
              enviados: <strong>{activity?.myCommentsCount ?? 0}</strong> • Denúncias enviadas:{' '}
              <strong>{activity?.myReports.length ?? 0}</strong>
            </p>
            {activity && activity.myReports.length > 0 && (
              <div className="stack" style={{ gap: '0.45rem' }}>
                <strong>Suas denúncias registradas:</strong>
                {activity.myReports.map((rep) => (
                  <div
                    key={rep.id}
                    className="alert-box row"
                    style={{ justifyContent: 'space-between' }}
                  >
                    <span>{rep.reason}</span>
                    <span className="pill-badge info">
                      Status: {rep.status} • {new Date(rep.createdAt).toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card stack">
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
              Eventos de proteção automática e contestação
            </h2>
            {!activity || activity.moderationEvents.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>
                Nenhum evento de moderação registrado na sua conta.
              </p>
            ) : (
              <div className="stack">
                {activity.moderationEvents.map((ev) => (
                  <div key={ev.id} className="alert-box warning stack" style={{ gap: '0.5rem' }}>
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <strong>Ação: {ev.actionTaken}</strong>
                      <span className="muted" style={{ fontSize: '0.82rem' }}>
                        {new Date(ev.createdAt).toLocaleString('pt-BR')}
                      </span>
                    </div>
                    <span>Motivo: {ev.reason}</span>
                    {ev.contested ? (
                      <div className="alert-box info">
                        <strong>Contestação registrada:</strong> {ev.contestMessage}
                      </div>
                    ) : (
                      <div className="row">
                        <input
                          aria-label="Mensagem de contestação"
                          className="input"
                          style={{ flex: 1 }}
                          placeholder="Explique por que deseja contestar esta sinalização..."
                          value={contestInputs[ev.id] ?? ''}
                          onChange={(e) =>
                            setContestInputs((prev) => ({ ...prev, [ev.id]: e.target.value }))
                          }
                        />
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => void handleContestModeration(ev.id)}
                        >
                          Contestar decisão
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
