import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Bot, LifeBuoy, PhoneCall, Search, ShieldAlert } from 'lucide-react';
import { ErrorState, LoadingState } from '../components/StateFeedback';
import { useAuth } from '../contexts/AuthContext';
import { ApiError, apiRequest } from '../services/api';
import type { ProtectionGuidesResponse } from '../types/aura';

export function ProtectionCenterPage() {
  const { user } = useAuth();
  const [data, setData] = useState<ProtectionGuidesResponse | null>(null);
  const [search, setSearch] = useState('');
  const [selectedGuideCode, setSelectedGuideCode] = useState<string>('situacoes_urgentes');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadGuides = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<ProtectionGuidesResponse>('/protection/guides');
      setData(res);
      if (res.guides.length > 0 && !res.guides.some((g) => g.code === selectedGuideCode)) {
        setSelectedGuideCode(res.guides[0]!.code);
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Erro ao carregar Central de Ajuda e Proteção.'
      );
    } finally {
      setLoading(false);
    }
  }, [selectedGuideCode]);

  useEffect(() => {
    void loadGuides();
  }, [loadGuides]);

  if (loading) return <LoadingState label="Carregando Central de Ajuda e Proteção..." />;
  if (error || !data) {
    return <ErrorState message={error ?? 'Erro inesperado.'} onRetry={() => void loadGuides()} />;
  }

  const term = search.trim().toLowerCase();
  const filteredGuides = data.guides.filter(
    (g) =>
      !term ||
      g.title.toLowerCase().includes(term) ||
      g.summary.toLowerCase().includes(term) ||
      g.steps.some((s) => s.toLowerCase().includes(term))
  );

  const activeGuide =
    filteredGuides.find((g) => g.code === selectedGuideCode) ?? filteredGuides[0] ?? null;

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div className="page-header">
        <div>
          <span className="pill-badge danger">Canais oficiais e emergências sempre visíveis</span>
          <h1 className="page-title" style={{ marginTop: '0.5rem' }}>
            Central de Ajuda e Proteção
          </h1>
          <p className="page-subtitle">{data.emergencyDisclaimer}</p>
        </div>
        <div className="row">
          <Link to={user ? '/modules/safety-bumps' : '/register'} className="btn btn-outline">
            {user ? 'Lombadas de Segurança' : 'Criar avatar para Lombadas'}
          </Link>
          <Link to={user ? '/agent' : '/login'} className="btn btn-primary">
            <Bot size={17} aria-hidden="true" />
            <span>{user ? 'Conversar com Mentoria AURA' : 'Entrar na Mentoria AURA'}</span>
          </Link>
        </div>
      </div>

      <section className="grid grid-3" aria-label="Canais oficiais verificáveis">
        {data.officialChannels.map((ch) => (
          <article key={ch.code} className="card stack">
            <div className="row">
              {ch.code.includes('190') ? (
                <ShieldAlert size={20} aria-hidden="true" />
              ) : ch.code.includes('180') || ch.code.includes('100') ? (
                <PhoneCall size={20} aria-hidden="true" />
              ) : (
                <LifeBuoy size={20} aria-hidden="true" />
              )}
              <h2 style={{ margin: 0, fontSize: '1.08rem' }}>{ch.name}</h2>
            </div>
            <strong style={{ color: 'var(--aura-indigo)' }}>{ch.contact}</strong>
            <p className="muted" style={{ margin: 0, fontSize: '0.92rem' }}>
              {ch.description}
            </p>
            <span className="pill-badge info">{ch.availability}</span>
            <span style={{ fontSize: '0.86rem' }}>
              <strong>Quando acionar:</strong> {ch.whenToUse}
            </span>
          </article>
        ))}
      </section>

      <section className="card stack">
        <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <div className="row">
            <BookOpen size={20} aria-hidden="true" />
            <h2 style={{ margin: 0, fontSize: '1.2rem' }}>
              Guias práticos de proteção e direitos digitais
            </h2>
          </div>
          <div className="row">
            <Search size={16} aria-hidden="true" />
            <input
              aria-label="Buscar nos guias de proteção"
              className="input"
              type="search"
              placeholder="Buscar tema (evidências, senhas, LGPD...)"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="split-layout">
          <nav className="stack" style={{ gap: '0.45rem' }} aria-label="Lista de guias práticos">
            {filteredGuides.map((g) => (
              <button
                key={g.code}
                type="button"
                className={`btn ${activeGuide?.code === g.code ? 'btn-primary' : 'btn-outline'}`}
                style={{ justifyContent: 'space-between', textAlign: 'left' }}
                onClick={() => setSelectedGuideCode(g.code)}
              >
                <span>{g.title}</span>
              </button>
            ))}
          </nav>

          {activeGuide ? (
            <article className="alert-box stack" style={{ gap: '0.8rem' }}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <h3 style={{ margin: 0, fontSize: '1.18rem' }}>{activeGuide.title}</h3>
                <span
                  className={`pill-badge ${
                    activeGuide.urgencyTag === 'urgente'
                      ? 'danger'
                      : activeGuide.urgencyTag === 'preventivo'
                        ? 'info'
                        : 'success'
                  }`}
                >
                  {activeGuide.urgencyTag}
                </span>
              </div>
              <p style={{ margin: 0 }}>{activeGuide.summary}</p>
              <div>
                <strong>Passos recomendados:</strong>
                <ul style={{ margin: '0.4rem 0 0', paddingLeft: '1.25rem' }} className="stack">
                  {activeGuide.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ul>
              </div>
              <div className="alert-box warning">
                <strong>Cuidados importantes:</strong>
                <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.2rem' }}>
                  {activeGuide.whatNotToDo.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </div>
            </article>
          ) : (
            <p className="muted">Nenhum guia correspondente à busca.</p>
          )}
        </div>
      </section>
    </div>
  );
}
