import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Plus, Radar, Search, ShieldAlert } from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from '../components/StateFeedback';
import { useAuth } from '../contexts/AuthContext';
import { ApiError, apiRequest } from '../services/api';
import type { AttentionLevel, ThreatCategory, ThreatRadarItem } from '../types/aura';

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

const ATTENTION_BADGE: Record<AttentionLevel, { label: string; tone: string }> = {
  low: { label: 'Atenção baixa', tone: 'success' },
  moderate: { label: 'Atenção moderada', tone: 'info' },
  high: { label: 'Atenção elevada', tone: 'warning' },
  urgent: { label: 'Urgente', tone: 'danger' },
};

export function ThreatRadarPage() {
  const { user } = useAuth();
  const canManage = user?.role === 'admin' || user?.role === 'analyst';

  const [items, setItems] = useState<ThreatRadarItem[]>([]);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [attentionFilter, setAttentionFilter] = useState('');
  const [search, setSearch] = useState('');

  const [showAdminForm, setShowAdminForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<ThreatCategory>('phishing_link');
  const [newAttention, setNewAttention] = useState<AttentionLevel>('moderate');
  const [newSummary, setNewSummary] = useState('');
  const [newHowItWorks, setNewHowItWorks] = useState('');
  const [newSignals, setNewSignals] = useState('');
  const [newProtect, setNewProtect] = useState('');
  const [newSource, setNewSource] = useState('Curadoria AURA');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadRadar = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (categoryFilter) params.set('category', categoryFilter);
      if (attentionFilter) params.set('attentionLevel', attentionFilter);
      if (search.trim()) params.set('search', search.trim());
      const query = params.toString() ? `?${params.toString()}` : '';
      const res = await apiRequest<{ items: ThreatRadarItem[] }>(`/threats/radar${query}`);
      setItems(res.items);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao consultar Radar de Ameaças.');
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, attentionFilter, search]);

  useEffect(() => {
    void loadRadar();
  }, [loadRadar]);

  const handleCreateRadar = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const signalsList = newSignals
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      const protectList = newProtect
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      await apiRequest('/threats/radar', {
        method: 'POST',
        body: JSON.stringify({
          title: newTitle.trim(),
          category: newCategory,
          attentionLevel: newAttention,
          summary: newSummary.trim(),
          howItWorks: newHowItWorks.trim(),
          attentionSignals: signalsList.length > 0 ? signalsList : ['Solicitação urgente fora do canal oficial.'],
          howToProtect: protectList.length > 0 ? protectList : ['Confirme diretamente no aplicativo oficial.'],
          source: newSource.trim(),
          isDemoContent: true,
          published: true,
        }),
      });
      setNewTitle('');
      setNewSummary('');
      setNewHowItWorks('');
      setNewSignals('');
      setNewProtect('');
      setShowAdminForm(false);
      setFeedback('Ameaça cadastrada no Radar com registro em auditoria.');
      await loadRadar();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao cadastrar item no Radar.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div className="page-header">
        <div>
          <div className="row">
            <Radar size={24} aria-hidden="true" />
            <h1 className="page-title">Radar de Ameaças</h1>
            <span className="pill-badge warning">Catálogo consultável (cenários demonstrativos)</span>
          </div>
          <p className="page-subtitle">
            Consulte táticas recorrentes de golpes, como funcionam, sinais de atenção e medidas de
            proteção. Conteúdos demonstrativos são sinalizados explicitamente para não confundir com
            alertas policiais em tempo real.
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowAdminForm((prev) => !prev)}
          >
            <Plus size={16} aria-hidden="true" />
            <span>{showAdminForm ? 'Fechar cadastro' : 'Cadastrar ameaça'}</span>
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

      {canManage && showAdminForm && (
        <section className="card stack">
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Cadastrar nova ameaça no Radar</h2>
          <form className="stack" onSubmit={(e) => void handleCreateRadar(e)}>
            <div className="grid grid-3">
              <input
                aria-label="Título da tática"
                className="input"
                placeholder="Título da tática..."
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                minLength={5}
                required
              />
              <select
                aria-label="Categoria da ameaça"
                className="input"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as ThreatCategory)}
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
              <select
                aria-label="Nível indicativo de atenção"
                className="input"
                value={newAttention}
                onChange={(e) => setNewAttention(e.target.value as AttentionLevel)}
              >
                <option value="low">Atenção baixa</option>
                <option value="moderate">Atenção moderada</option>
                <option value="high">Atenção elevada</option>
                <option value="urgent">Urgente</option>
              </select>
            </div>
            <input
              aria-label="Resumo do golpe"
              className="input"
              placeholder="Resumo do golpe..."
              value={newSummary}
              onChange={(e) => setNewSummary(e.target.value)}
              minLength={10}
              required
            />
            <textarea
              aria-label="Como funciona o golpe"
              className="input"
              rows={2}
              placeholder="Como funciona..."
              value={newHowItWorks}
              onChange={(e) => setNewHowItWorks(e.target.value)}
              minLength={10}
              required
            />
            <div className="grid grid-2">
              <textarea
                aria-label="Sinais de atenção (um por linha)"
                className="input"
                rows={2}
                placeholder="Sinais de atenção (um por linha)"
                value={newSignals}
                onChange={(e) => setNewSignals(e.target.value)}
              />
              <textarea
                aria-label="Como se proteger (um por linha)"
                className="input"
                rows={2}
                placeholder="Como se proteger (um por linha)"
                value={newProtect}
                onChange={(e) => setNewProtect(e.target.value)}
              />
            </div>
            <input
              aria-label="Fonte da informação"
              className="input"
              placeholder="Fonte da informação..."
              value={newSource}
              onChange={(e) => setNewSource(e.target.value)}
              required
            />
            <button type="submit" className="btn btn-primary" disabled={saving}>
              Salvar no Radar de Ameaças
            </button>
          </form>
        </section>
      )}

      <section className="card">
        <div className="grid grid-3">
          <div className="row">
            <Search size={17} aria-hidden="true" />
            <input
              aria-label="Buscar no Radar de Ameaças"
              className="input"
              style={{ flex: 1 }}
              type="search"
              placeholder="Buscar por golpe, link, código..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            aria-label="Filtrar por categoria"
            className="input"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">Todas as categorias</option>
            {CATEGORY_OPTIONS.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Filtrar por nível de atenção"
            className="input"
            value={attentionFilter}
            onChange={(e) => setAttentionFilter(e.target.value)}
          >
            <option value="">Todos os níveis de atenção</option>
            <option value="urgent">Urgente</option>
            <option value="high">Atenção elevada</option>
            <option value="moderate">Atenção moderada</option>
            <option value="low">Atenção baixa</option>
          </select>
        </div>
      </section>

      {loading ? (
        <LoadingState label="Consultando Radar de Ameaças..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadRadar()} />
      ) : items.length === 0 ? (
        <EmptyState
          title="Nenhuma ameaça encontrada com os filtros atuais"
          description="Tente limpar a busca ou selecionar outra categoria."
        />
      ) : (
        <div className="stack">
          {items.map((item) => (
            <article key={item.id} className="card stack">
              <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <div className="row">
                  <ShieldAlert size={19} aria-hidden="true" />
                  <h2 style={{ margin: 0, fontSize: '1.2rem' }}>{item.title}</h2>
                </div>
                <div className="row">
                  <span className="pill-badge">{item.categoryLabel}</span>
                  <span className={`pill-badge ${ATTENTION_BADGE[item.attentionLevel].tone}`}>
                    {ATTENTION_BADGE[item.attentionLevel].label}
                  </span>
                  {item.isDemoContent && (
                    <span className="pill-badge warning">Conteúdo demonstrativo</span>
                  )}
                </div>
              </div>

              <p style={{ margin: 0 }}>{item.summary}</p>
              <div className="alert-box">
                <strong>Como funciona:</strong> {item.howItWorks}
              </div>

              <div className="grid grid-2">
                <div>
                  <strong>Sinais de atenção:</strong>
                  <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.2rem' }}>
                    {item.attentionSignals.map((sig) => (
                      <li key={sig}>{sig}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <strong>Como se proteger:</strong>
                  <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.2rem' }}>
                    {item.howToProtect.map((prot) => (
                      <li key={prot}>{prot}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="row muted" style={{ justifyContent: 'space-between', fontSize: '0.84rem' }}>
                <span>Fonte: {item.source}</span>
                <span>Atualizado em {new Date(item.updatedAt).toLocaleDateString('pt-BR')}</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
