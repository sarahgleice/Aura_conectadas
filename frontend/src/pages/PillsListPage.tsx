import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Clock,
  GraduationCap,
  Heart,
  History,
  Search,
  Sparkles,
} from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from '../components/StateFeedback';
import { ApiError, apiRequest } from '../services/api';
import type { EditorialCategoryDto, EditorialFormat, KnowledgePillSummary } from '../types/aura';

interface EditorialHomeResponse {
  featuredPill: KnowledgePillSummary | null;
  latestPills: KnowledgePillSummary[];
  editorialCategories: EditorialCategoryDto[];
  favorites: KnowledgePillSummary[];
  history: Array<{
    pill: KnowledgePillSummary;
    lastAccessedAt: string;
    readProgressPercent: number;
  }>;
  recommendedTracks: Array<{
    id: string;
    slug: string;
    title: string;
    description: string;
  }>;
  personalizationEnabled: boolean;
}

const FORMAT_LABELS: Record<EditorialFormat, string> = {
  artigo: 'Artigo',
  reflexao: 'Reflexão',
  historia: 'História',
  pergunta_provocadora: 'Pergunta provocadora',
  guia_pratico: 'Guia prático',
  lista_educativa: 'Lista educativa',
  mitos_e_verdades: 'Mitos e verdades',
  analise_digital: 'Análise digital',
  conscientizacao: 'Conscientização',
  entrevista_relato: 'Relato / Entrevista',
  serie: 'Série especial',
};

export function PillsListPage() {
  const [home, setHome] = useState<EditorialHomeResponse | null>(null);
  const [pills, setPills] = useState<KnowledgePillSummary[]>([]);
  const [tab, setTab] = useState<'explore' | 'favorites' | 'history'>('explore');

  const [search, setSearch] = useState('');
  const [editorialCategory, setEditorialCategory] = useState('');
  const [format, setFormat] = useState<EditorialFormat | ''>('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMagazine = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (editorialCategory) params.set('editorialCategory', editorialCategory);
      if (format) params.set('format', format);

      const [homeRes, listRes] = await Promise.all([
        apiRequest<EditorialHomeResponse>('/knowledge/editorial/home'),
        apiRequest<{ pills: KnowledgePillSummary[] }>(
          `/knowledge/pills${params.toString() ? `?${params.toString()}` : ''}`
        ),
      ]);

      setHome(homeRes);
      setPills(listRes.pills);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Não foi possível carregar as Pílulas do Conhecimento.'
      );
    } finally {
      setLoading(false);
    }
  }, [search, editorialCategory, format]);

  useEffect(() => {
    void loadMagazine();
  }, [loadMagazine]);

  const handleToggleFavorite = async (pillId: string) => {
    try {
      const res = await apiRequest<{ pillId: string; isFavorite: boolean }>(
        `/knowledge/pills/${pillId}/favorite`,
        {
          method: 'POST',
          body: JSON.stringify({}),
        }
      );
      setPills((prev) =>
        prev.map((p) => (p.id === pillId ? { ...p, isFavorite: res.isFavorite } : p))
      );
      setHome((prev) => {
        if (!prev) return prev;
        const nextFeatured =
          prev.featuredPill && prev.featuredPill.id === pillId
            ? { ...prev.featuredPill, isFavorite: res.isFavorite }
            : prev.featuredPill;
        return {
          ...prev,
          featuredPill: nextFeatured,
          latestPills: prev.latestPills.map((p) =>
            p.id === pillId ? { ...p, isFavorite: res.isFavorite } : p
          ),
        };
      });
      await loadMagazine();
    } catch {
      // erro silencioso — estado anterior mantido
    }
  };

  if (loading && !home) {
    return <LoadingState label="Carregando revista editorial AURA..." />;
  }
  if (error && !home) {
    return <ErrorState message={error} onRetry={() => void loadMagazine()} />;
  }
  if (!home) return null;

  const displayedExplorePills = pills;
  const featured = home.featuredPill;

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      {/* Editorial Masthead */}
      <header className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div className="stack" style={{ gap: '0.35rem' }}>
          <span className="pill-badge info" style={{ width: 'fit-content' }}>
            <BookOpen size={14} aria-hidden="true" />
            <span>Módulo 2 — Revista Digital Editorial AURA</span>
          </span>
          <h1 className="page-title" style={{ margin: 0 }}>
            Pílulas do Conhecimento
          </h1>
          <p className="muted" style={{ margin: 0, maxWidth: '68ch' }}>
            Artigos autorais, histórias, reflexões críticas e perguntas provocadoras para ampliar sua
            consciência digital, financeira e afetiva — no seu ritmo, sem obrigação de testes.
          </p>
        </div>
        <Link to="/trilhas" className="btn btn-secondary">
          <GraduationCap size={16} aria-hidden="true" />
          <span>Explorar Trilhas de Aprendizado</span>
        </Link>
      </header>

      {/* Publicação em destaque */}
      {featured && (
        <section className="editorial-cover-hero" aria-label="Publicação editorial em destaque">
          <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span className="editorial-kicker">
              <Sparkles size={15} aria-hidden="true" />
              <span>Edição em Destaque • {FORMAT_LABELS[featured.editorialFormat ?? 'artigo']}</span>
            </span>
            <span className="pill-badge hero-badge">
              <Clock size={14} aria-hidden="true" />
              <span>{featured.estimatedReadMinutes} min de leitura</span>
            </span>
          </div>

          <div className="stack" style={{ gap: '0.5rem' }}>
            <h2 style={{ margin: 0, fontSize: '1.65rem', lineHeight: 1.2 }}>{featured.title}</h2>
            {featured.subtitle && (
              <p className="hero-lead" style={{ margin: 0, fontSize: '1.05rem', maxWidth: '72ch' }}>
                {featured.subtitle}
              </p>
            )}
            <p className="hero-caption" style={{ margin: 0, maxWidth: '72ch' }}>
              {featured.description}
            </p>
          </div>

          <div className="row" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
            <Link to={`/pills/${featured.id}`} className="btn btn-primary">
              <BookOpen size={16} aria-hidden="true" />
              <span>Ler publicação</span>
            </Link>
            <button
              type="button"
              className="btn btn-secondary"
              aria-pressed={Boolean(featured.isFavorite)}
              onClick={() => void handleToggleFavorite(featured.id)}
            >
              <Heart size={16} aria-hidden="true" />
              <span>{featured.isFavorite ? 'Salvo nos favoritos' : 'Favoritar'}</span>
            </button>
          </div>
        </section>
      )}

      {/* Abas da Revista */}
      <div className="edu-tabs" role="tablist" aria-label="Seções da revista Pílulas do Conhecimento">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'explore'}
          className={`edu-tab ${tab === 'explore' ? 'active' : ''}`}
          onClick={() => setTab('explore')}
        >
          Explorar Publicações ({displayedExplorePills.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'favorites'}
          className={`edu-tab ${tab === 'favorites' ? 'active' : ''}`}
          onClick={() => setTab('favorites')}
        >
          <Heart size={15} aria-hidden="true" /> Favoritos ({home.favorites.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'history'}
          className={`edu-tab ${tab === 'history' ? 'active' : ''}`}
          onClick={() => setTab('history')}
        >
          <History size={15} aria-hidden="true" /> Histórico de leitura ({home.history.length})
        </button>
      </div>

      {tab === 'explore' && (
        <>
          {/* Busca + Filtros */}
          <section className="card stack" style={{ gap: '0.9rem' }} aria-label="Filtros editoriais">
            <div className="grid grid-2">
              <div className="field">
                <label htmlFor="pill-search">Buscar tema, palavra-chave ou título</label>
                <div className="row" style={{ flexWrap: 'nowrap' }}>
                  <Search size={17} aria-hidden="true" />
                  <input
                    id="pill-search"
                    className="input"
                    type="search"
                    placeholder="ex.: controle afetivo, senhas, LGPD, golpe..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="pill-format">Formato editorial</label>
                <select
                  id="pill-format"
                  className="select"
                  value={format}
                  onChange={(e) => setFormat(e.target.value as EditorialFormat | '')}
                >
                  <option value="">Todos os formatos</option>
                  {Object.entries(FORMAT_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="stack" style={{ gap: '0.45rem' }}>
              <strong style={{ fontSize: '0.9rem' }}>Categorias Editoriais</strong>
              <div className="tracks-category-strip">
                <button
                  type="button"
                  className={`track-chip ${editorialCategory === '' ? 'active' : ''}`}
                  onClick={() => setEditorialCategory('')}
                >
                  Todas
                </button>
                {home.editorialCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    className={`track-chip ${editorialCategory === cat.slug ? 'active' : ''}`}
                    onClick={() => setEditorialCategory(cat.slug)}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {displayedExplorePills.length === 0 ? (
            <EmptyState
              title="Nenhuma publicação encontrada"
              description="Tente limpar os filtros ou buscar outro termo editorial."
            />
          ) : (
            <section className="editorial-magazine-grid" aria-label="Grade de publicações editoriais">
              {displayedExplorePills.map((pill) => (
                <article
                  key={pill.id}
                  className="card stack"
                  style={{ justifyContent: 'space-between', gap: '0.85rem' }}
                >
                  <div className="stack" style={{ gap: '0.5rem' }}>
                    <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                      <span className="pill-badge">
                        {pill.editorialCategory?.name ?? pill.categoryLabel}
                      </span>
                      <span className="pill-badge info">
                        {FORMAT_LABELS[pill.editorialFormat ?? 'artigo']}
                      </span>
                    </div>

                    <h2 style={{ margin: 0, fontSize: '1.18rem', lineHeight: 1.3 }}>{pill.title}</h2>
                    {pill.subtitle && (
                      <p className="muted" style={{ margin: 0, fontWeight: 600, fontSize: '0.92rem' }}>
                        {pill.subtitle}
                      </p>
                    )}
                    <p className="muted" style={{ margin: 0 }}>
                      {pill.description}
                    </p>
                  </div>

                  <div className="stack" style={{ gap: '0.65rem' }}>
                    <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                      <span className="muted" style={{ fontSize: '0.84rem' }}>
                        <Clock size={14} aria-hidden="true" /> {pill.estimatedReadMinutes} min •{' '}
                        {pill.authorName ?? 'Equipe Editorial AURA'}
                      </span>
                      <span className="pill-badge success">
                        {pill.quizOptional !== false ? 'Quiz opcional' : 'Com desafio'}
                      </span>
                    </div>

                    <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                      <Link to={`/pills/${pill.id}`} className="btn btn-primary">
                        Ler artigo
                      </Link>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        aria-pressed={Boolean(pill.isFavorite)}
                        onClick={() => void handleToggleFavorite(pill.id)}
                      >
                        <Heart size={15} aria-hidden="true" />
                        <span>{pill.isFavorite ? 'Favorito' : 'Favoritar'}</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </section>
          )}
        </>
      )}

      {tab === 'favorites' && (
        <section className="stack" aria-label="Publicações favoritas">
          {home.favorites.length === 0 ? (
            <EmptyState
              title="Você ainda não favoritou nenhuma leitura"
              description="Salve artigos, reflexões ou perguntas provocadoras para revisitar sempre que quiser."
            />
          ) : (
            <div className="editorial-magazine-grid">
              {home.favorites.map((pill) => (
                <article key={pill.id} className="card stack" style={{ justifyContent: 'space-between' }}>
                  <div className="stack" style={{ gap: '0.45rem' }}>
                    <span className="pill-badge">
                      {pill.editorialCategory?.name ?? pill.categoryLabel}
                    </span>
                    <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{pill.title}</h2>
                    <p className="muted" style={{ margin: 0 }}>
                      {pill.description}
                    </p>
                  </div>
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <Link to={`/pills/${pill.id}`} className="btn btn-primary">
                      Continuar leitura
                    </Link>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => void handleToggleFavorite(pill.id)}
                    >
                      Remover dos favoritos
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'history' && (
        <section className="stack" aria-label="Histórico recente de leituras">
          {home.history.length === 0 ? (
            <EmptyState
              title="Nenhuma leitura recente registrada"
              description="Ao abrir uma publicação nas Pílulas do Conhecimento, seu progresso de leitura aparecerá aqui."
            />
          ) : (
            <div className="stack">
              {home.history.map((item) => (
                <article
                  key={item.pill.id}
                  className="card row"
                  style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.85rem' }}
                >
                  <div className="stack" style={{ gap: '0.25rem' }}>
                    <strong>{item.pill.title}</strong>
                    <span className="muted" style={{ fontSize: '0.86rem' }}>
                      Progresso de leitura: {item.readProgressPercent}% • Último acesso em{' '}
                      {new Date(item.lastAccessedAt).toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                  <Link to={`/pills/${item.pill.id}`} className="btn btn-secondary">
                    Reabrir publicação
                  </Link>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Trilhas de Aprendizado conectadas */}
      {home.recommendedTracks.length > 0 && (
        <section className="card stack" style={{ gap: '0.85rem' }} aria-label="Trilhas relacionadas">
          <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <div className="stack" style={{ gap: '0.2rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.18rem' }}>
                Quer aprofundar em formação estruturada?
              </h2>
              <p className="muted" style={{ margin: 0, fontSize: '0.9rem' }}>
                {home.personalizationEnabled
                  ? 'Trilhas conectadas aos temas que você lê e acompanha na AURA.'
                  : 'Sugestões temáticas gerais (personalização desativada por sua escolha).'}
              </p>
            </div>
            <Link to="/trilhas" className="btn btn-secondary">
              Ver todas as trilhas
            </Link>
          </div>

          <div className="grid grid-2">
            {home.recommendedTracks.map((track) => (
              <Link
                key={track.id}
                to={`/trilhas/${track.slug}`}
                className="card stack"
                style={{ textDecoration: 'none', gap: '0.35rem' }}
              >
                <strong className="row">
                  <GraduationCap size={16} aria-hidden="true" /> {track.title}
                </strong>
                <span className="muted" style={{ fontSize: '0.88rem' }}>
                  {track.description}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
