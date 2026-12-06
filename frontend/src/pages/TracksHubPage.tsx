import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  ExternalLink,
  GraduationCap,
  Search,
  Sparkles,
} from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from '../components/StateFeedback';
import { ApiError, apiRequest } from '../services/api';
import type {
  CoursePricingModel,
  ExternalCourseDto,
  LearningCategoryDto,
  LearningTrackDto,
} from '../types/aura';

interface TracksOverviewResponse {
  personalizationEnabled: boolean;
  categories: LearningCategoryDto[];
  tracks: LearningTrackDto[];
  featuredCourses: ExternalCourseDto[];
  recentCourses: ExternalCourseDto[];
  myProgressSummary: {
    savedCount: number;
    inProgressCount: number;
    completedCount: number;
  };
  recommendedPills: Array<{
    id: string;
    slug: string;
    title: string;
    description: string;
    estimatedReadMinutes: number;
  }>;
}

export function TracksHubPage() {
  const [overview, setOverview] = useState<TracksOverviewResponse | null>(null);
  const [courses, setCourses] = useState<ExternalCourseDto[]>([]);
  const [tab, setTab] = useState<'explore' | 'tracks' | 'my_courses'>('explore');

  const [search, setSearch] = useState('');
  const [categorySlug, setCategorySlug] = useState('');
  const [level, setLevel] = useState('');
  const [pricingModel, setPricingModel] = useState<CoursePricingModel | ''>('');
  const [workloadBucket, setWorkloadBucket] = useState('');
  const [progressFilter, setProgressFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingPref, setSavingPref] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (categorySlug) params.set('categorySlug', categorySlug);
      if (level) params.set('level', level);
      if (pricingModel) params.set('pricingModel', pricingModel);
      if (workloadBucket) params.set('workloadBucket', workloadBucket);
      if (progressFilter) params.set('progressFilter', progressFilter);

      const [ovRes, coursesRes] = await Promise.all([
        apiRequest<TracksOverviewResponse>('/tracks/overview'),
        apiRequest<{ courses: ExternalCourseDto[] }>(
          `/tracks/courses${params.toString() ? `?${params.toString()}` : ''}`
        ),
      ]);
      setOverview(ovRes);
      setCourses(coursesRes.courses);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Não foi possível carregar as trilhas.');
    } finally {
      setLoading(false);
    }
  }, [search, categorySlug, level, pricingModel, workloadBucket, progressFilter]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleTogglePersonalization = async () => {
    if (!overview) return;
    setSavingPref(true);
    try {
      const res = await apiRequest<{ personalizationEnabled: boolean }>('/tracks/personalization', {
        method: 'PUT',
        body: JSON.stringify({ personalizationEnabled: !overview.personalizationEnabled }),
      });
      setOverview((prev) =>
        prev ? { ...prev, personalizationEnabled: res.personalizationEnabled } : prev
      );
    } catch {
      // mantém estado atual em erro transitório
    } finally {
      setSavingPref(false);
    }
  };

  const handleQuickSave = async (course: ExternalCourseDto) => {
    try {
      const nextSaved = !(course.userProgress?.saved ?? false);
      const res = await apiRequest<{ progress: ExternalCourseDto['userProgress'] }>(
        `/tracks/courses/${course.id}/progress`,
        {
          method: 'PUT',
          body: JSON.stringify({ saved: nextSaved }),
        }
      );
      setCourses((prev) =>
        prev.map((c) => (c.id === course.id ? { ...c, userProgress: res.progress } : c))
      );
    } catch {
      // erro silencioso tratado na tela de detalhe
    }
  };

  if (loading && !overview) {
    return <LoadingState label="Carregando Trilhas de Aprendizado..." />;
  }
  if (error && !overview) {
    return <ErrorState message={error} onRetry={() => void loadData()} />;
  }
  if (!overview) return null;

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <section className="tracks-hero stack" style={{ gap: '0.85rem' }}>
        <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <span className="pill-badge hero-badge">
            <GraduationCap size={15} aria-hidden="true" />
            <span>Módulo 1 — Formação Estruturada</span>
          </span>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={savingPref}
            onClick={() => void handleTogglePersonalization()}
          >
            <Sparkles size={15} aria-hidden="true" />
            <span>
              {overview.personalizationEnabled
                ? 'Recomendações personalizadas: Ativas'
                : 'Recomendações personalizadas: Desativadas'}
            </span>
          </button>
        </div>

        <h1 className="page-title" style={{ margin: 0 }}>
          Trilhas de Aprendizado
        </h1>
        <p className="hero-lead" style={{ margin: 0, maxWidth: '72ch' }}>
          Curadoria de cursos gratuitos e confiáveis de instituições oficiais e parceiras
          externas. A AURA organiza seu percurso por temas e você acessa a formação diretamente na
          plataforma de origem, registrando aqui seu progresso manual.
        </p>

        <div className="row" style={{ flexWrap: 'wrap', gap: '0.6rem' }}>
          <span className="pill-badge hero-badge">
            Salvos: {overview.myProgressSummary.savedCount}
          </span>
          <span className="pill-badge hero-badge">
            Iniciados: {overview.myProgressSummary.inProgressCount}
          </span>
          <span className="pill-badge hero-badge">
            Concluídos: {overview.myProgressSummary.completedCount}
          </span>
          <Link to="/pills" className="btn btn-secondary">
            <BookOpen size={15} aria-hidden="true" />
            <span>Ir para Pílulas Editoriais</span>
          </Link>
        </div>
      </section>

      <div className="edu-tabs" role="tablist" aria-label="Visões de Trilhas e Cursos">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'explore'}
          className={`edu-tab ${tab === 'explore' ? 'active' : ''}`}
          onClick={() => {
            setTab('explore');
            setProgressFilter('');
          }}
        >
          Explorar Cursos ({courses.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'tracks'}
          className={`edu-tab ${tab === 'tracks' ? 'active' : ''}`}
          onClick={() => setTab('tracks')}
        >
          Trilhas Organizadas ({overview.tracks.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'my_courses'}
          className={`edu-tab ${tab === 'my_courses' ? 'active' : ''}`}
          onClick={() => {
            setTab('my_courses');
            if (!progressFilter) setProgressFilter('saved');
          }}
        >
          Meus Cursos e Progresso
        </button>
      </div>

      {/* Barra de Categorias */}
      <section className="card stack" style={{ gap: '0.75rem' }} aria-label="Categorias das trilhas">
        <strong style={{ fontSize: '0.95rem' }}>8 Categorias de Formação</strong>
        <div className="tracks-category-strip">
          <button
            type="button"
            className={`track-chip ${categorySlug === '' ? 'active' : ''}`}
            onClick={() => setCategorySlug('')}
          >
            Todas
          </button>
          {overview.categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`track-chip ${categorySlug === cat.slug ? 'active' : ''}`}
              onClick={() => setCategorySlug(cat.slug)}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </section>

      {tab === 'tracks' ? (
        <section className="grid grid-2" aria-label="Trilhas recomendadas">
          {overview.tracks
            .filter((t) => !categorySlug || t.category.slug === categorySlug)
            .map((track) => (
              <article
                key={track.id}
                className="card stack"
                style={{ justifyContent: 'space-between' }}
              >
                <div className="stack" style={{ gap: '0.55rem' }}>
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <span className="pill-badge">{track.category.name}</span>
                    <span className="pill-badge info">{track.levelLabel}</span>
                  </div>
                  <h2 style={{ margin: 0, fontSize: '1.22rem' }}>{track.title}</h2>
                  <p className="muted" style={{ margin: 0 }}>
                    {track.description}
                  </p>
                  <div className="stack" style={{ gap: '0.3rem', marginTop: '0.35rem' }}>
                    <div
                      className="row"
                      style={{ justifyContent: 'space-between', fontSize: '0.85rem' }}
                    >
                      <span>
                        {track.completedCoursesCount} de {track.coursesCount} curso(s) concluído(s)
                      </span>
                      <strong>{track.progressPercent}%</strong>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${track.progressPercent}%` }}
                      />
                    </div>
                  </div>
                </div>
                <div className="row" style={{ paddingTop: '0.5rem' }}>
                  <Link to={`/trilhas/${track.slug}`} className="btn btn-primary">
                    <Compass size={16} aria-hidden="true" />
                    <span>Abrir trilha</span>
                  </Link>
                </div>
              </article>
            ))}
        </section>
      ) : (
        <>
          <section className="card grid grid-4" aria-label="Filtros de cursos">
            <div className="field">
              <label htmlFor="course-search">Buscar curso ou plataforma</label>
              <div className="row" style={{ flexWrap: 'nowrap' }}>
                <Search size={17} aria-hidden="true" />
                <input
                  id="course-search"
                  className="input"
                  type="search"
                  placeholder="ex.: LGPD, EV.G, finanças..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="course-level">Nível</label>
              <select
                id="course-level"
                className="select"
                value={level}
                onChange={(e) => setLevel(e.target.value)}
              >
                <option value="">Todos os níveis</option>
                <option value="beginner">Iniciante</option>
                <option value="intermediate">Intermediário</option>
                <option value="advanced">Avançado</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="course-pricing">Gratuidade e certificado</label>
              <select
                id="course-pricing"
                className="select"
                value={pricingModel}
                onChange={(e) => setPricingModel(e.target.value as CoursePricingModel | '')}
              >
                <option value="">Todas as classificações</option>
                <option value="free_with_certificate">Gratuito, inclusive certificado</option>
                <option value="free_paid_certificate">Curso gratuito, certificado pago</option>
                <option value="free_with_conditions">Gratuito com condições</option>
                <option value="paid">Pago</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="course-workload">
                {tab === 'my_courses' ? 'Status pessoal' : 'Carga horária'}
              </label>
              {tab === 'my_courses' ? (
                <select
                  id="course-workload"
                  className="select"
                  value={progressFilter}
                  onChange={(e) => setProgressFilter(e.target.value)}
                >
                  <option value="saved">Salvos</option>
                  <option value="in_progress">Iniciados</option>
                  <option value="completed">Concluídos</option>
                </select>
              ) : (
                <select
                  id="course-workload"
                  className="select"
                  value={workloadBucket}
                  onChange={(e) => setWorkloadBucket(e.target.value)}
                >
                  <option value="">Qualquer duração</option>
                  <option value="short">Curto (até 5h)</option>
                  <option value="medium">Médio (6h a 15h)</option>
                  <option value="long">Extenso (mais de 15h)</option>
                </select>
              )}
            </div>
          </section>

          {courses.length === 0 ? (
            <EmptyState
              title="Nenhum curso encontrado para esses filtros"
              description="Ajuste os filtros ou limpe a busca para visualizar todas as oportunidades verificadas."
              actionLabel="Limpar filtros"
              onAction={() => {
                setSearch('');
                setCategorySlug('');
                setLevel('');
                setPricingModel('');
                setWorkloadBucket('');
                setProgressFilter('');
              }}
            />
          ) : (
            <div className="grid grid-2">
              {courses.map((course) => (
                <article key={course.id} className="card course-card">
                  <div className="stack" style={{ gap: '0.55rem' }}>
                    <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                      <span className="pill-badge">{course.category.name}</span>
                      <div className="row" style={{ gap: '0.35rem' }}>
                        {course.featured && <span className="pill-badge info">Destaque</span>}
                        {course.userProgress?.status === 'completed' && (
                          <span className="pill-badge success">
                            <CheckCircle2 size={13} /> Concluído
                          </span>
                        )}
                      </div>
                    </div>

                    <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{course.title}</h2>
                    <p className="muted" style={{ margin: 0, fontSize: '0.92rem' }}>
                      {course.description}
                    </p>

                    <div className="row" style={{ flexWrap: 'wrap', gap: '0.5rem', fontSize: '0.84rem' }}>
                      <span className="pill-badge">{course.platform.name}</span>
                      <span className="pill-badge">{course.levelLabel}</span>
                      <span className="pill-badge success">{course.pricingLabel}</span>
                      {course.workloadHours !== null && (
                        <span className="muted row" style={{ gap: '0.25rem' }}>
                          <Clock size={14} aria-hidden="true" /> {course.workloadHours}h
                        </span>
                      )}
                    </div>
                  </div>

                  <div
                    className="row"
                    style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}
                  >
                    <div className="row">
                      <Link to={`/trilhas/cursos/${course.id}`} className="btn btn-primary">
                        <span>Ver detalhes do curso</span>
                      </Link>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => void handleQuickSave(course)}
                      >
                        <BookmarkCheck size={15} aria-hidden="true" />
                        <span>{course.userProgress?.saved ? 'Salvo' : 'Salvar'}</span>
                      </button>
                    </div>
                    <a
                      href={course.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline"
                      title="Abrir plataforma oficial externa em nova aba"
                    >
                      <span>Site oficial</span>
                      <ExternalLink size={14} aria-hidden="true" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {overview.recommendedPills.length > 0 && (
        <section className="card stack">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
              Pílulas do Conhecimento para Refletir em Paralelo
            </h2>
            <Link to="/pills" className="btn btn-outline">
              Ver revista editorial
            </Link>
          </div>
          <div className="grid grid-2">
            {overview.recommendedPills.slice(0, 2).map((pill) => (
              <div
                key={pill.id}
                className="alert-box stack"
                style={{ justifyContent: 'space-between' }}
              >
                <div>
                  <strong>{pill.title}</strong>
                  <p className="muted" style={{ margin: '0.25rem 0 0', fontSize: '0.88rem' }}>
                    {pill.description}
                  </p>
                </div>
                <Link to={`/pills/${pill.id}`} className="btn btn-secondary">
                  Ler pílula ({pill.estimatedReadMinutes} min)
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
