import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2, Clock, Search } from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from '../components/StateFeedback';
import { ApiError, apiRequest } from '../services/api';
import type { KnowledgeCategory, KnowledgePillSummary } from '../types/aura';

interface PillsResponse {
  pills: KnowledgePillSummary[];
  categories: Array<{ key: KnowledgeCategory; label: string }>;
}

export function PillsListPage() {
  const [data, setData] = useState<PillsResponse | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPills = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (selectedCategory) params.set('category', selectedCategory);
      if (search.trim()) params.set('search', search.trim());
      const qs = params.toString();
      const res = await apiRequest<PillsResponse>(`/knowledge/pills${qs ? `?${qs}` : ''}`);
      setData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao carregar pílulas.');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, search]);

  useEffect(() => {
    void loadPills();
  }, [loadPills]);

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Pílulas do Conhecimento</h1>
          <p className="page-subtitle">
            Escolha qualquer tema livremente, sem ordem obrigatória. Leia no seu ritmo e pratique
            com 3 perguntas de compreensão.
          </p>
        </div>
        <Link to="/hierarchy" className="btn btn-secondary">
          Ver minha hierarquia
        </Link>
      </div>

      <section className="card grid grid-2" aria-label="Filtros de pílulas">
        <div className="field">
          <label htmlFor="pills-search">Buscar por título ou tema</label>
          <div className="row" style={{ flexWrap: 'nowrap' }}>
            <Search size={18} aria-hidden="true" />
            <input
              id="pills-search"
              className="input"
              type="search"
              placeholder="ex.: golpes, LGPD, IA, senhas..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="pills-category">Filtrar por categoria</label>
          <select
            id="pills-category"
            className="select"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <option value="">Todas as 10 categorias</option>
            {data?.categories.map((cat) => (
              <option key={cat.key} value={cat.key}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>
      </section>

      {loading ? (
        <LoadingState label="Carregando Pílulas do Conhecimento..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadPills()} />
      ) : !data || data.pills.length === 0 ? (
        <EmptyState
          title="Nenhuma pílula encontrada"
          description="Tente limpar o filtro de categoria ou buscar por outro termo."
          actionLabel="Mostrar todas"
          onAction={() => {
            setSelectedCategory('');
            setSearch('');
          }}
        />
      ) : (
        <div className="grid grid-2">
          {data.pills.map((pill) => (
            <article
              key={pill.id}
              className="card stack"
              style={{ justifyContent: 'space-between' }}
            >
              <div className="stack" style={{ gap: '0.6rem' }}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <span className="pill-badge">{pill.categoryLabel}</span>
                  <div className="row" style={{ gap: '0.4rem' }}>
                    {pill.isDemoContent && (
                      <span className="pill-badge info">Demonstrativo</span>
                    )}
                    {pill.isRead && (
                      <span className="pill-badge success">
                        <CheckCircle2 size={14} /> Lida
                      </span>
                    )}
                  </div>
                </div>

                <h2 style={{ margin: 0, fontSize: '1.2rem' }}>{pill.title}</h2>
                <p className="muted" style={{ margin: 0 }}>
                  {pill.description}
                </p>
              </div>

              <div
                className="row"
                style={{ justifyContent: 'space-between', paddingTop: '0.5rem' }}
              >
                <span className="muted row" style={{ gap: '0.35rem', fontSize: '0.88rem' }}>
                  <Clock size={15} /> {pill.estimatedReadMinutes} min de leitura
                  {pill.quizPassed && (
                    <span className="pill-badge success" style={{ marginLeft: '0.4rem' }}>
                      Quiz aprovado ({pill.bestScorePercent}%)
                    </span>
                  )}
                </span>
                <div className="row">
                  <Link to={`/pills/${pill.id}`} className="btn btn-primary">
                    <BookOpen size={16} />
                    <span>{pill.isRead ? 'Reler pílula' : 'Ler pílula'}</span>
                  </Link>
                  <Link to={`/pills/${pill.id}/quiz`} className="btn btn-secondary">
                    Quiz
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
