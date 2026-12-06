import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import { ErrorState, LoadingState } from '../components/StateFeedback';
import { ApiError, apiRequest } from '../services/api';
import type { ExternalCourseDto } from '../types/aura';

interface CourseDetailResponse {
  course: ExternalCourseDto;
  relatedPills: Array<{
    id: string;
    slug: string;
    title: string;
    description: string;
    estimatedReadMinutes: number;
  }>;
}

export function CourseDetailPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const [data, setData] = useState<CourseDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [saved, setSaved] = useState(false);
  const [status, setStatus] = useState<'saved' | 'in_progress' | 'completed'>('saved');
  const [certificateObtained, setCertificateObtained] = useState(false);
  const [personalNotes, setPersonalNotes] = useState('');
  const [interestTag, setInterestTag] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadCourse = useCallback(async () => {
    if (!courseId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<CourseDetailResponse>(`/tracks/courses/${courseId}`);
      setData(res);
      const prog = res.course.userProgress;
      setSaved(prog?.saved ?? false);
      setStatus(prog?.status ?? 'saved');
      setCertificateObtained(prog?.certificateObtained ?? false);
      setPersonalNotes(prog?.personalNotes ?? '');
      setInterestTag(prog?.interestTag ?? '');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao carregar curso.');
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    void loadCourse();
  }, [loadCourse]);

  const handleSaveProgress = async (e: FormEvent) => {
    e.preventDefault();
    if (!courseId) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{
        progress: ExternalCourseDto['userProgress'];
        pointsAwarded: number;
      }>(`/tracks/courses/${courseId}/progress`, {
        method: 'PUT',
        body: JSON.stringify({
          saved,
          status,
          certificateObtained,
          personalNotes: personalNotes.trim() || null,
          interestTag: interestTag.trim() || null,
        }),
      });
      setData((prev) =>
        prev ? { ...prev, course: { ...prev.course, userProgress: res.progress } } : prev
      );
      setFeedback(
        res.pointsAwarded > 0
          ? `Progresso salvo! +${res.pointsAwarded} pontos adicionados ao seu percurso.`
          : 'Seu progresso manual foi atualizado com segurança.'
      );
    } catch (err) {
      setFeedback(err instanceof ApiError ? err.message : 'Não foi possível salvar progresso.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState label="Carregando detalhes do curso..." />;
  if (error || !data) {
    return <ErrorState message={error ?? 'Curso não encontrado.'} onRetry={() => void loadCourse()} />;
  }

  const { course, relatedPills } = data;

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <Link
          to={course.track ? `/trilhas/${course.track.slug}` : '/trilhas'}
          className="btn btn-outline"
        >
          <ArrowLeft size={16} />
          <span>{course.track ? `Voltar para ${course.track.title}` : 'Voltar para Trilhas'}</span>
        </Link>
        <span className="pill-badge">{course.category.name}</span>
      </div>

      <article className="card stack" style={{ gap: '1.1rem' }}>
        <div className="row" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
          <span className="pill-badge info">{course.platform.name}</span>
          <span className="pill-badge">{course.levelLabel}</span>
          <span className="pill-badge">{course.modalityLabel}</span>
          <span className="pill-badge success">{course.pricingLabel}</span>
          {course.isFreeVerified && (
            <span className="pill-badge success">
              <ShieldCheck size={14} /> Gratuidade verificada
            </span>
          )}
        </div>

        <h1 className="page-title" style={{ margin: 0 }}>
          {course.title}
        </h1>
        <p style={{ margin: 0 }}>{course.description}</p>

        <div className="grid grid-3">
          <div className="alert-box">
            <strong>Carga horária</strong>
            <p className="muted" style={{ margin: '0.25rem 0 0' }}>
              {course.workloadHours ? `${course.workloadHours} horas` : 'Leitura / ritmo livre'}
            </p>
          </div>
          <div className="alert-box">
            <strong>Idioma e requisitos</strong>
            <p className="muted" style={{ margin: '0.25rem 0 0' }}>
              {course.language} • {course.prerequisites ?? 'Sem pré-requisitos formais'}
            </p>
          </div>
          <div className="alert-box">
            <strong>Última verificação</strong>
            <p className="muted" style={{ margin: '0.25rem 0 0' }}>
              {course.lastVerifiedAt
                ? new Date(course.lastVerifiedAt).toLocaleDateString('pt-BR')
                : 'Em verificação'}
            </p>
          </div>
        </div>

        <div className="alert-box stack" style={{ gap: '0.35rem' }}>
          <div className="row">
            <Award size={17} aria-hidden="true" />
            <strong>Informações sobre certificado e custos</strong>
          </div>
          <p style={{ margin: 0 }}>{course.certificateInfo}</p>
          {course.additionalCostsInfo && (
            <p className="muted" style={{ margin: 0, fontSize: '0.88rem' }}>
              <strong>Observação de custos:</strong> {course.additionalCostsInfo}
            </p>
          )}
        </div>

        <div className="external-exit-notice stack" style={{ gap: '0.65rem' }}>
          <div>
            <strong>Acesso à plataforma externa:</strong> {course.externalHostingNotice}
          </div>
          <div>
            <a
              href={course.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
            >
              <span>Acessar curso em {course.platform.name} (você sairá da AURA)</span>
              <ExternalLink size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
      </article>

      <section className="card stack">
        <h2 style={{ margin: 0, fontSize: '1.2rem' }}>
          Acompanhamento Manual de Progresso
        </h2>
        <p className="muted" style={{ margin: 0 }}>
          Como a formação acontece na plataforma externa, registre aqui quando iniciar, concluir ou
          emitir seu certificado.
        </p>

        <form className="stack" onSubmit={(e) => void handleSaveProgress(e)}>
          <div className="grid grid-2">
            <div className="field">
              <label htmlFor="course-status">Situação do curso</label>
              <select
                id="course-status"
                className="select"
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as 'saved' | 'in_progress' | 'completed')
                }
              >
                <option value="saved">Salvo para fazer depois</option>
                <option value="in_progress">Iniciado</option>
                <option value="completed">Concluído</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="course-interest-tag">Organizar por interesse (opcional)</label>
              <input
                id="course-interest-tag"
                className="input"
                placeholder="ex.: Meta de carreira, Segurança da família..."
                value={interestTag}
                onChange={(e) => setInterestTag(e.target.value)}
              />
            </div>
          </div>

          <div className="row" style={{ flexWrap: 'wrap', gap: '1.25rem' }}>
            <label className="row" style={{ cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={saved}
                onChange={(e) => setSaved(e.target.checked)}
              />
              <BookmarkCheck size={16} aria-hidden="true" />
              <span>Manter salvo em Meus Cursos</span>
            </label>

            <label className="row" style={{ cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={certificateObtained}
                onChange={(e) => setCertificateObtained(e.target.checked)}
              />
              <CheckCircle2 size={16} aria-hidden="true" />
              <span>Já obtive o certificado na plataforma oficial</span>
            </label>
          </div>

          <div className="field">
            <label htmlFor="course-notes">Observações pessoais (privadas)</label>
            <textarea
              id="course-notes"
              className="textarea"
              rows={3}
              placeholder="Anote pontos importantes, módulo atual ou lembretes de estudo..."
              value={personalNotes}
              onChange={(e) => setPersonalNotes(e.target.value)}
            />
          </div>

          {feedback && (
            <div className="alert-box success" role="status">
              {feedback}
            </div>
          )}

          <div>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Salvando...' : 'Salvar progresso manual'}
            </button>
          </div>
        </form>
      </section>

      {relatedPills.length > 0 && (
        <section className="card stack">
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
            Pílulas do Conhecimento Relacionadas a este Curso
          </h2>
          <div className="grid grid-3">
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
                <Link to={`/pills/${pill.id}`} className="btn btn-secondary">
                  <BookOpen size={15} />
                  <span>Ler publicação ({pill.estimatedReadMinutes} min)</span>
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
