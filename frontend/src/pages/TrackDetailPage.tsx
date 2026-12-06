import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, CheckCircle2, Clock, ExternalLink, GraduationCap } from 'lucide-react';
import { ErrorState, LoadingState } from '../components/StateFeedback';
import { ApiError, apiRequest } from '../services/api';
import type { ExternalCourseDto, LearningTrackDto } from '../types/aura';

interface TrackDetailResponse {
  track: LearningTrackDto & {
    modules: Array<{
      id: string;
      slug: string;
      title: string;
      description: string;
      courses: ExternalCourseDto[];
    }>;
    unassignedCourses: ExternalCourseDto[];
  };
  relatedPills: Array<{
    id: string;
    slug: string;
    title: string;
    description: string;
    estimatedReadMinutes: number;
  }>;
}

export function TrackDetailPage() {
  const { trackIdOrSlug } = useParams<{ trackIdOrSlug: string }>();
  const [data, setData] = useState<TrackDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTrack = useCallback(async () => {
    if (!trackIdOrSlug) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<TrackDetailResponse>(`/tracks/${trackIdOrSlug}`);
      setData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao carregar trilha.');
    } finally {
      setLoading(false);
    }
  }, [trackIdOrSlug]);

  useEffect(() => {
    void loadTrack();
  }, [loadTrack]);

  if (loading) return <LoadingState label="Abrindo trilha de aprendizado..." />;
  if (error || !data) {
    return <ErrorState message={error ?? 'Trilha não encontrada.'} onRetry={() => void loadTrack()} />;
  }

  const { track, relatedPills } = data;

  const renderCourseRow = (course: ExternalCourseDto) => (
    <article
      key={course.id}
      className="alert-box stack"
      style={{ gap: '0.65rem' }}
    >
      <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <div className="stack" style={{ gap: '0.2rem' }}>
          <strong style={{ fontSize: '1.05rem' }}>{course.title}</strong>
          <span className="muted" style={{ fontSize: '0.88rem' }}>
            Plataforma: <strong>{course.platform.name}</strong> • {course.pricingLabel}
            {course.workloadHours ? ` • ${course.workloadHours}h` : ''}
          </span>
        </div>
        {course.userProgress?.status === 'completed' && (
          <span className="pill-badge success">
            <CheckCircle2 size={14} /> Concluído
          </span>
        )}
      </div>
      <p style={{ margin: 0, fontSize: '0.92rem' }}>{course.description}</p>
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <Link to={`/trilhas/cursos/${course.id}`} className="btn btn-primary">
          <GraduationCap size={15} aria-hidden="true" />
          <span>Detalhes e Progresso Manual</span>
        </Link>
        <a
          href={course.officialUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-outline"
        >
          <span>Acessar plataforma oficial</span>
          <ExternalLink size={14} aria-hidden="true" />
        </a>
      </div>
    </article>
  );

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <Link to="/trilhas" className="btn btn-outline">
          <ArrowLeft size={16} />
          <span>Voltar para Trilhas</span>
        </Link>
        <span className="pill-badge">{track.category.name}</span>
      </div>

      <section className="tracks-hero stack" style={{ gap: '0.75rem' }}>
        <span className="pill-badge hero-badge" style={{ alignSelf: 'flex-start' }}>
          Nível {track.levelLabel} • {track.coursesCount} curso(s) curado(s)
        </span>
        <h1 className="page-title" style={{ margin: 0 }}>
          {track.title}
        </h1>
        <p className="hero-lead" style={{ margin: 0 }}>
          {track.description}
        </p>
        <p style={{ margin: 0, fontSize: '0.92rem' }}>
          <strong>Objetivo formativo:</strong> {track.objective}
        </p>
        <div className="stack" style={{ gap: '0.35rem' }}>
          <div className="row" style={{ justifyContent: 'space-between', fontSize: '0.9rem' }}>
            <span>
              Seu progresso informado: {track.completedCoursesCount}/{track.coursesCount}
            </span>
            <strong>{track.progressPercent}%</strong>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${track.progressPercent}%` }} />
          </div>
        </div>
      </section>

      <div className="external-exit-notice">
        <strong>Transparência sobre cursos externos:</strong> Os cursos reunidos nesta trilha são
        gratuitos e ministrados pelas plataformas oficiais indicadas em cada card. A AURA atua como
        curadora e organizadora da sua jornada.
      </div>

      {track.modules.map((mod) => (
        <section key={mod.id} className="card stack">
          <div>
            <h2 style={{ margin: 0, fontSize: '1.2rem' }}>{mod.title}</h2>
            <p className="muted" style={{ margin: '0.25rem 0 0' }}>
              {mod.description}
            </p>
          </div>
          <div className="stack" style={{ gap: '0.75rem' }}>
            {mod.courses.map(renderCourseRow)}
          </div>
        </section>
      ))}

      {track.unassignedCourses.length > 0 && (
        <section className="card stack">
          <h2 style={{ margin: 0, fontSize: '1.2rem' }}>Cursos da Trilha</h2>
          <div className="stack" style={{ gap: '0.75rem' }}>
            {track.unassignedCourses.map(renderCourseRow)}
          </div>
        </section>
      )}

      {track.complementaryResources.length > 0 && (
        <section className="card stack">
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Recursos Complementares</h2>
          <div className="grid grid-2">
            {track.complementaryResources.map((res) => (
              <div key={res.title} className="alert-box">
                <span className="pill-badge">{res.type}</span>
                <strong style={{ display: 'block', marginTop: '0.35rem' }}>{res.title}</strong>
                <p className="muted" style={{ margin: '0.25rem 0 0', fontSize: '0.88rem' }}>
                  {res.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {relatedPills.length > 0 && (
        <section className="card stack">
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
            Pílulas do Conhecimento Relacionadas
          </h2>
          <div className="grid grid-2">
            {relatedPills.map((pill) => (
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
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <span className="muted row" style={{ gap: '0.25rem', fontSize: '0.84rem' }}>
                    <Clock size={14} /> {pill.estimatedReadMinutes} min
                  </span>
                  <Link to={`/pills/${pill.id}`} className="btn btn-secondary">
                    <BookOpen size={15} />
                    <span>Ler publicação</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
