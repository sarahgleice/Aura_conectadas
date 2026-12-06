import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Archive,
  BookOpen,
  CheckCircle2,
  FolderKanban,
  GraduationCap,
  PlusCircle,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from '../components/StateFeedback';
import { useAuth } from '../contexts/AuthContext';
import { ApiError, apiRequest } from '../services/api';
import type {
  CourseAvailabilityStatus,
  CoursePricingModel,
  EditorialFormat,
} from '../types/aura';

type CourseModality = 'online_self_paced' | 'online_live' | 'hybrid' | 'in_person';
type PillStatus = 'draft' | 'published' | 'archived';

interface AdminWorkspaceData {
  categories: Array<{
    id: string;
    slug: string;
    name: string;
    description: string;
    orderIndex: number;
    active: boolean;
  }>;
  platforms: Array<{
    id: string;
    slug: string;
    name: string;
    officialUrl: string;
    trusted: boolean;
  }>;
  tracks: Array<{
    id: string;
    slug: string;
    title: string;
    level: string;
    status: PillStatus;
    featured: boolean;
    category: { id: string; name: string; slug: string };
  }>;
  courses: Array<{
    id: string;
    slug: string;
    title: string;
    officialUrl: string;
    availabilityStatus: CourseAvailabilityStatus;
    pricingModel: CoursePricingModel;
    isFreeVerified: boolean;
    lastVerifiedAt: string | null;
    certificateInfo: string;
    platform: { id: string; name: string; slug: string };
    category: { id: string; name: string; slug: string };
    track: { id: string; title: string; slug: string } | null;
  }>;
  editorialCategories: Array<{
    id: string;
    slug: string;
    name: string;
    description: string;
  }>;
  pills: Array<{
    id: string;
    slug: string;
    title: string;
    subtitle: string | null;
    status: PillStatus;
    featured: boolean;
    editorialFormat: EditorialFormat;
    estimatedReadMinutes: number;
    authorName: string;
    editorialCategory: { id: string; name: string; slug: string } | null;
    relatedTrack: { id: string; title: string; slug: string } | null;
  }>;
}

const PRICING_LABELS: Record<CoursePricingModel, string> = {
  free_with_certificate: 'Gratuito com certificado',
  free_paid_certificate: 'Gratuito, certificado pago',
  free_with_conditions: 'Gratuito com condições',
  paid: 'Pago',
};

const AVAILABILITY_LABELS: Record<CourseAvailabilityStatus, string> = {
  available: 'Disponível',
  temporarily_unavailable: 'Indisponível temporariamente',
  archived: 'Arquivado',
  unverified: 'Não verificado',
};

const EDITORIAL_FORMAT_OPTIONS: Array<{ value: EditorialFormat; label: string }> = [
  { value: 'artigo', label: 'Artigo' },
  { value: 'reflexao', label: 'Reflexão' },
  { value: 'historia', label: 'História' },
  { value: 'pergunta_provocadora', label: 'Pergunta provocadora' },
  { value: 'guia_pratico', label: 'Guia prático' },
  { value: 'lista_educativa', label: 'Lista educativa' },
  { value: 'mitos_e_verdades', label: 'Mitos e verdades' },
  { value: 'analise_digital', label: 'Análise digital' },
  { value: 'conscientizacao', label: 'Conscientização' },
  { value: 'entrevista_relato', label: 'Entrevista / Relato' },
  { value: 'serie', label: 'Série' },
];

const LEGACY_CATEGORY_OPTIONS = [
  { value: 'seguranca_digital', label: 'Segurança digital' },
  { value: 'golpes_e_fraudes', label: 'Golpes e fraudes' },
  { value: 'manipulacao_e_coercao', label: 'Manipulação e coerção' },
  { value: 'violencia_psicologica_e_emocional', label: 'Violência psicológica e emocional' },
  { value: 'violencia_sexual_digital', label: 'Violência sexual digital' },
  { value: 'privacidade_e_protecao_de_dados', label: 'Privacidade e proteção de dados' },
  { value: 'direitos_digitais_e_lgpd', label: 'Direitos digitais e LGPD' },
  { value: 'ia_e_pensamento_critico', label: 'IA e pensamento crítico' },
  { value: 'autonomia_tecnologica', label: 'Autonomia tecnológica' },
  { value: 'trabalho_renda_e_tecnologia', label: 'Trabalho, renda e tecnologia' },
] as const;

export function EducationAdminPage() {
  const { user } = useAuth();
  const isAuthorized = user?.role === 'admin' || user?.role === 'analyst';

  const [tab, setTab] = useState<'courses' | 'tracks' | 'pills'>('courses');
  const [workspace, setWorkspace] = useState<AdminWorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Curso form state
  const [courseTitle, setCourseTitle] = useState('');
  const [courseSlug, setCourseSlug] = useState('');
  const [courseDesc, setCourseDesc] = useState('');
  const [courseUrl, setCourseUrl] = useState('https://');
  const [coursePlatformId, setCoursePlatformId] = useState('');
  const [courseCategoryId, setCourseCategoryId] = useState('');
  const [courseTrackId, setCourseTrackId] = useState('');
  const [coursePricing, setCoursePricing] = useState<CoursePricingModel>('free_with_certificate');
  const [courseFreeVerified, setCourseFreeVerified] = useState(true);
  const [courseWorkload, setCourseWorkload] = useState('10');
  const [courseLevel, setCourseLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [courseModality, setCourseModality] = useState<CourseModality>('online_self_paced');
  const [courseCertInfo, setCourseCertInfo] = useState('Certificado digital gratuito mediante conclusão na plataforma parceira.');
  const [courseExtraCosts, setCourseExtraCosts] = useState('');

  // Categoria & Trilha form state
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [trackTitle, setTrackTitle] = useState('');
  const [trackSlug, setTrackSlug] = useState('');
  const [trackDesc, setTrackDesc] = useState('');
  const [trackObjective, setTrackObjective] = useState('');
  const [trackCategoryId, setTrackCategoryId] = useState('');
  const [trackLevel, setTrackLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');

  // Pílula editorial form state
  const [pillTitle, setPillTitle] = useState('');
  const [pillSlug, setPillSlug] = useState('');
  const [pillSubtitle, setPillSubtitle] = useState('');
  const [pillDesc, setPillDesc] = useState('');
  const [pillCategory, setPillCategory] = useState<string>('manipulacao_e_coercao');
  const [pillEditorialCategoryId, setPillEditorialCategoryId] = useState('');
  const [pillFormat, setPillFormat] = useState<EditorialFormat>('artigo');
  const [pillReadMinutes, setPillReadMinutes] = useState('4');
  const [pillSummary, setPillSummary] = useState('');
  const [pillSectionHeading, setPillSectionHeading] = useState('Contexto e análise crítica');
  const [pillSectionBody, setPillSectionBody] = useState('');
  const [pillReflectionQ, setPillReflectionQ] = useState('');
  const [pillSituation, setPillSituation] = useState('');
  const [pillAction, setPillAction] = useState('');
  const [pillAuthor, setPillAuthor] = useState('Equipe Editorial AURA');
  const [pillStatus, setPillStatus] = useState<PillStatus>('draft');
  const [pillFeatured, setPillFeatured] = useState(false);
  const [pillQuizOptional, setPillQuizOptional] = useState(true);
  const [pillRelatedTrackId, setPillRelatedTrackId] = useState('');

  const loadWorkspace = useCallback(async () => {
    if (!isAuthorized) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<AdminWorkspaceData>('/admin/education/workspace');
      setWorkspace(data);
      if (!coursePlatformId && data.platforms[0]) setCoursePlatformId(data.platforms[0].id);
      if (!courseCategoryId && data.categories[0]) setCourseCategoryId(data.categories[0].id);
      if (!trackCategoryId && data.categories[0]) setTrackCategoryId(data.categories[0].id);
      if (!pillEditorialCategoryId && data.editorialCategories[0]) {
        setPillEditorialCategoryId(data.editorialCategories[0].id);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao carregar área de curadoria.');
    } finally {
      setLoading(false);
    }
  }, [isAuthorized, coursePlatformId, courseCategoryId, trackCategoryId, pillEditorialCategoryId]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  if (!isAuthorized) {
    return (
      <section className="stack" aria-label="Área restrita de curadoria">
        <div className="card stack" style={{ maxWidth: '720px' }}>
          <div className="row">
            <ShieldAlert size={24} aria-hidden="true" />
            <h1 style={{ margin: 0 }}>Acesso restrito — Curadoria Editorial e Trilhas</h1>
          </div>
          <p className="muted">
            Este espaço de gestão é exclusivo para perfis <strong>Analista</strong> e{' '}
            <strong>Administradora</strong>. Usuárias participantes acessam os conteúdos publicados
            pelos módulos Trilhas de Aprendizado e Pílulas do Conhecimento.
          </p>
        </div>
      </section>
    );
  }

  const handleVerifyCourse = async (
    courseId: string,
    availabilityStatus: CourseAvailabilityStatus,
    isFreeVerified?: boolean
  ) => {
    setNotice(null);
    setError(null);
    try {
      await apiRequest(`/admin/tracks/courses/${courseId}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({
          availabilityStatus,
          ...(isFreeVerified !== undefined ? { isFreeVerified } : {}),
        }),
      });
      setNotice('Status de verificação e transparência do curso atualizado.');
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Falha ao verificar curso.');
    }
  };

  const handleCreateCourse = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setNotice(null);
    setError(null);
    try {
      await apiRequest('/admin/tracks/courses', {
        method: 'POST',
        body: JSON.stringify({
          slug: courseSlug.trim(),
          title: courseTitle.trim(),
          description: courseDesc.trim(),
          platformId: coursePlatformId,
          officialUrl: courseUrl.trim(),
          categoryId: courseCategoryId,
          trackId: courseTrackId || null,
          workloadHours: Number(courseWorkload) || null,
          level: courseLevel,
          modality: courseModality,
          availabilityStatus: courseFreeVerified ? 'available' : 'unverified',
          pricingModel: coursePricing,
          isFreeVerified: courseFreeVerified,
          certificateInfo: courseCertInfo.trim(),
          additionalCostsInfo: courseExtraCosts.trim() || null,
        }),
      });
      setCourseTitle('');
      setCourseSlug('');
      setCourseDesc('');
      setCourseUrl('https://');
      setCourseExtraCosts('');
      setNotice('Curso externo cadastrado com validação de link e transparência.');
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao cadastrar curso externo.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateCategory = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setNotice(null);
    setError(null);
    try {
      await apiRequest('/admin/tracks/categories', {
        method: 'POST',
        body: JSON.stringify({
          slug: catSlug.trim(),
          name: catName.trim(),
          description: catDesc.trim(),
          orderIndex: (workspace?.categories.length ?? 0) + 1,
          active: true,
        }),
      });
      setCatName('');
      setCatSlug('');
      setCatDesc('');
      setNotice('Categoria de trilha criada com sucesso.');
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao criar categoria.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateTrack = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setNotice(null);
    setError(null);
    try {
      await apiRequest('/admin/tracks', {
        method: 'POST',
        body: JSON.stringify({
          slug: trackSlug.trim(),
          title: trackTitle.trim(),
          description: trackDesc.trim(),
          objective: trackObjective.trim(),
          categoryId: trackCategoryId,
          level: trackLevel,
          status: 'published',
          orderIndex: (workspace?.tracks.length ?? 0) + 1,
          relatedPillCategories: ['seguranca_digital'],
        }),
      });
      setTrackTitle('');
      setTrackSlug('');
      setTrackDesc('');
      setTrackObjective('');
      setNotice('Trilha de Aprendizado publicada com sucesso.');
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao criar trilha.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreatePill = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setNotice(null);
    setError(null);
    try {
      await apiRequest('/admin/pills', {
        method: 'POST',
        body: JSON.stringify({
          slug: pillSlug.trim(),
          title: pillTitle.trim(),
          subtitle: pillSubtitle.trim() || null,
          description: pillDesc.trim(),
          category: pillCategory,
          editorialFormat: pillFormat,
          editorialCategoryId: pillEditorialCategoryId || null,
          estimatedReadMinutes: Number(pillReadMinutes) || 3,
          content: {
            summary: pillSummary.trim(),
            sections: [
              {
                heading: pillSectionHeading.trim(),
                body: pillSectionBody.trim(),
              },
            ],
          },
          reflectionQuestion: pillReflectionQ.trim() || null,
          practicalSituation: pillSituation.trim() || null,
          practicalAction: pillAction.trim() || null,
          featured: pillFeatured,
          quizOptional: pillQuizOptional,
          authorName: pillAuthor.trim() || 'Equipe Editorial AURA',
          status: pillStatus,
          relatedTrackId: pillRelatedTrackId || null,
        }),
      });
      setPillTitle('');
      setPillSlug('');
      setPillSubtitle('');
      setPillDesc('');
      setPillSummary('');
      setPillSectionBody('');
      setPillReflectionQ('');
      setPillSituation('');
      setPillAction('');
      setNotice('Publicação editorial registrada nas Pílulas do Conhecimento.');
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao criar publicação editorial.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetPillStatus = async (pillId: string, status: PillStatus) => {
    setNotice(null);
    setError(null);
    try {
      await apiRequest(`/admin/pills/${pillId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setNotice(`Status editorial atualizado para "${status}".`);
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao alterar status da pílula.');
    }
  };

  if (loading && !workspace) return <LoadingState label="Carregando painel de curadoria..." />;
  if (error && !workspace) return <ErrorState message={error} onRetry={loadWorkspace} />;

  return (
    <section className="stack" aria-label="Painel de Curadoria e Editorial AURA">
      <header className="tracks-hero stack" style={{ gap: '0.75rem' }}>
        <span className="pill-badge hero-badge" style={{ width: 'fit-content' }}>
          <ShieldCheck size={16} aria-hidden="true" />
          <span>Painel de Curadoria & Editorial (RBAC: {user?.role})</span>
        </span>
        <h1 className="page-title" style={{ margin: 0 }}>
          Curadoria de Trilhas, Cursos Externos e Revista Pílulas
        </h1>
        <p className="hero-lead" style={{ margin: 0, maxWidth: '72ch' }}>
          Gerencie plataformas verificadas, valide links oficiais (<code>https://</code>) e a
          gratuidade dos cursos externos, e publique ou arquive artigos editoriais sem alterar dados
          privados de usuárias.
        </p>
      </header>

      {notice && (
        <div className="alert-box" role="status">
          <CheckCircle2 size={16} aria-hidden="true" /> <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="alert-box" role="alert">
          <ShieldAlert size={16} aria-hidden="true" /> <span>{error}</span>
        </div>
      )}

      <div className="edu-tabs" role="tablist" aria-label="Áreas de curadoria">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'courses'}
          className={`edu-tab ${tab === 'courses' ? 'active' : ''}`}
          onClick={() => setTab('courses')}
        >
          <GraduationCap size={16} aria-hidden="true" /> Cursos Externos ({workspace?.courses.length ?? 0})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'tracks'}
          className={`edu-tab ${tab === 'tracks' ? 'active' : ''}`}
          onClick={() => setTab('tracks')}
        >
          <FolderKanban size={16} aria-hidden="true" /> Trilhas e Categorias ({workspace?.tracks.length ?? 0})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'pills'}
          className={`edu-tab ${tab === 'pills' ? 'active' : ''}`}
          onClick={() => setTab('pills')}
        >
          <BookOpen size={16} aria-hidden="true" /> Pílulas Editoriais ({workspace?.pills.length ?? 0})
        </button>
      </div>

      {tab === 'courses' && workspace && (
        <div className="stack">
          <div className="card stack">
            <h2 className="row" style={{ margin: 0 }}>
              <PlusCircle size={18} aria-hidden="true" /> Cadastrar Novo Curso Externo Verificado
            </h2>
            <p className="muted" style={{ margin: 0 }}>
              Regra editorial: um curso nunca pode ser classificado como gratuito sem confirmação em{' '}
              <code>isFreeVerified</code>. Somente URLs <code>http://</code> ou <code>https://</code> são
              aceitas.
            </p>
            <form onSubmit={handleCreateCourse} className="stack">
              <div className="edu-form-grid">
                <label className="stack" style={{ gap: '0.3rem' }}>
                  <span>Título do curso</span>
                  <input
                    className="input"
                    required
                    value={courseTitle}
                    onChange={(e) => setCourseTitle(e.target.value)}
                    placeholder="Ex.: Segurança Digital no Dia a Dia"
                  />
                </label>
                <label className="stack" style={{ gap: '0.3rem' }}>
                  <span>Slug único</span>
                  <input
                    className="input"
                    required
                    value={courseSlug}
                    onChange={(e) => setCourseSlug(e.target.value)}
                    placeholder="ex-seguranca-digital-dia"
                  />
                </label>
                <label className="stack" style={{ gap: '0.3rem' }}>
                  <span>Plataforma externa</span>
                  <select
                    className="input"
                    value={coursePlatformId}
                    onChange={(e) => setCoursePlatformId(e.target.value)}
                  >
                    {workspace.platforms.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="stack" style={{ gap: '0.3rem' }}>
                  <span>Categoria temática</span>
                  <select
                    className="input"
                    value={courseCategoryId}
                    onChange={(e) => setCourseCategoryId(e.target.value)}
                  >
                    {workspace.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="stack" style={{ gap: '0.3rem' }}>
                  <span>Trilha vinculada (opcional)</span>
                  <select
                    className="input"
                    value={courseTrackId}
                    onChange={(e) => setCourseTrackId(e.target.value)}
                  >
                    <option value="">Sem vínculo direto</option>
                    {workspace.tracks.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="stack" style={{ gap: '0.3rem' }}>
                  <span>URL oficial externa</span>
                  <input
                    className="input"
                    type="url"
                    required
                    value={courseUrl}
                    onChange={(e) => setCourseUrl(e.target.value)}
                    placeholder="https://www.escolavirtual.gov.br/..."
                  />
                </label>
                <label className="stack" style={{ gap: '0.3rem' }}>
                  <span>Modelo de gratuidade</span>
                  <select
                    className="input"
                    value={coursePricing}
                    onChange={(e) => setCoursePricing(e.target.value as CoursePricingModel)}
                  >
                    {Object.entries(PRICING_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="stack" style={{ gap: '0.3rem' }}>
                  <span>Carga horária (horas)</span>
                  <input
                    className="input"
                    type="number"
                    min={1}
                    max={500}
                    value={courseWorkload}
                    onChange={(e) => setCourseWorkload(e.target.value)}
                  />
                </label>
                <label className="stack" style={{ gap: '0.3rem' }}>
                  <span>Nível</span>
                  <select
                    className="input"
                    value={courseLevel}
                    onChange={(e) =>
                      setCourseLevel(e.target.value as 'beginner' | 'intermediate' | 'advanced')
                    }
                  >
                    <option value="beginner">Iniciante</option>
                    <option value="intermediate">Intermediário</option>
                    <option value="advanced">Avançado</option>
                  </select>
                </label>
                <label className="stack" style={{ gap: '0.3rem' }}>
                  <span>Modalidade</span>
                  <select
                    className="input"
                    value={courseModality}
                    onChange={(e) => setCourseModality(e.target.value as CourseModality)}
                  >
                    <option value="online_self_paced">Online autoinstrucional</option>
                    <option value="online_live">Online ao vivo</option>
                    <option value="hybrid">Híbrido</option>
                    <option value="in_person">Presencial</option>
                  </select>
                </label>
              </div>
              <label className="stack" style={{ gap: '0.3rem' }}>
                <span>Descrição transparente do curso</span>
                <textarea
                  className="input"
                  rows={2}
                  required
                  value={courseDesc}
                  onChange={(e) => setCourseDesc(e.target.value)}
                />
              </label>
              <div className="edu-form-grid">
                <label className="stack" style={{ gap: '0.3rem' }}>
                  <span>Informação de certificado</span>
                  <input
                    className="input"
                    required
                    value={courseCertInfo}
                    onChange={(e) => setCourseCertInfo(e.target.value)}
                  />
                </label>
                <label className="stack" style={{ gap: '0.3rem' }}>
                  <span>Condições ou custos adicionais (opcional)</span>
                  <input
                    className="input"
                    value={courseExtraCosts}
                    onChange={(e) => setCourseExtraCosts(e.target.value)}
                    placeholder="Ex.: Certificado pago opcionalmente"
                  />
                </label>
              </div>
              <label className="row" style={{ cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={courseFreeVerified}
                  onChange={(e) => setCourseFreeVerified(e.target.checked)}
                />
                <span>Gratuidade e link oficial verificados manualmente pela curadoria</span>
              </label>
              <div className="row">
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Salvando...' : 'Salvar curso externo'}
                </button>
              </div>
            </form>
          </div>

          <div className="stack">
            <h2>Cursos cadastrados e status de verificação</h2>
            {workspace.courses.length === 0 ? (
              <EmptyState title="Nenhum curso cadastrado" description="Cadastre um curso acima." />
            ) : (
              workspace.courses.map((course) => (
                <article key={course.id} className="card stack">
                  <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                    <div>
                      <strong>{course.title}</strong>
                      <div className="muted" style={{ fontSize: '0.88rem' }}>
                        {course.platform.name} • {course.category.name} • {PRICING_LABELS[course.pricingModel]}
                      </div>
                    </div>
                    <div className="row" style={{ flexWrap: 'wrap', gap: '0.4rem' }}>
                      <span
                        className={`pill-badge ${
                          course.availabilityStatus === 'available' ? 'success' : 'warn'
                        }`}
                      >
                        {AVAILABILITY_LABELS[course.availabilityStatus]}
                      </span>
                      <span className={`pill-badge ${course.isFreeVerified ? 'success' : 'info'}`}>
                        {course.isFreeVerified ? 'Gratuidade verificada' : 'Aguardando verificação'}
                      </span>
                    </div>
                  </div>
                  <div className="row" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => handleVerifyCourse(course.id, 'available', true)}
                    >
                      <CheckCircle2 size={14} aria-hidden="true" /> Marcar disponível e verificado
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => handleVerifyCourse(course.id, 'temporarily_unavailable')}
                    >
                      Marcar indisponível
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => handleVerifyCourse(course.id, 'archived')}
                    >
                      <Archive size={14} aria-hidden="true" /> Arquivar
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'tracks' && workspace && (
        <div className="stack">
          <div className="edu-form-grid">
            <form onSubmit={handleCreateCategory} className="card stack">
              <h2 style={{ margin: 0 }}>Nova Categoria de Trilha</h2>
              <label className="stack" style={{ gap: '0.3rem' }}>
                <span>Nome</span>
                <input
                  className="input"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                />
              </label>
              <label className="stack" style={{ gap: '0.3rem' }}>
                <span>Slug</span>
                <input
                  className="input"
                  required
                  value={catSlug}
                  onChange={(e) => setCatSlug(e.target.value)}
                />
              </label>
              <label className="stack" style={{ gap: '0.3rem' }}>
                <span>Descrição</span>
                <textarea
                  className="input"
                  rows={2}
                  required
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                />
              </label>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                Criar categoria
              </button>
            </form>

            <form onSubmit={handleCreateTrack} className="card stack">
              <h2 style={{ margin: 0 }}>Nova Trilha de Aprendizado</h2>
              <label className="stack" style={{ gap: '0.3rem' }}>
                <span>Título da trilha</span>
                <input
                  className="input"
                  required
                  value={trackTitle}
                  onChange={(e) => setTrackTitle(e.target.value)}
                />
              </label>
              <label className="stack" style={{ gap: '0.3rem' }}>
                <span>Slug</span>
                <input
                  className="input"
                  required
                  value={trackSlug}
                  onChange={(e) => setTrackSlug(e.target.value)}
                />
              </label>
              <label className="stack" style={{ gap: '0.3rem' }}>
                <span>Categoria</span>
                <select
                  className="input"
                  value={trackCategoryId}
                  onChange={(e) => setTrackCategoryId(e.target.value)}
                >
                  {workspace.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="stack" style={{ gap: '0.3rem' }}>
                <span>Nível</span>
                <select
                  className="input"
                  value={trackLevel}
                  onChange={(e) =>
                    setTrackLevel(e.target.value as 'beginner' | 'intermediate' | 'advanced')
                  }
                >
                  <option value="beginner">Iniciante</option>
                  <option value="intermediate">Intermediário</option>
                  <option value="advanced">Avançado</option>
                </select>
              </label>
              <label className="stack" style={{ gap: '0.3rem' }}>
                <span>Objetivo formativo</span>
                <input
                  className="input"
                  required
                  value={trackObjective}
                  onChange={(e) => setTrackObjective(e.target.value)}
                />
              </label>
              <label className="stack" style={{ gap: '0.3rem' }}>
                <span>Descrição</span>
                <textarea
                  className="input"
                  rows={2}
                  required
                  value={trackDesc}
                  onChange={(e) => setTrackDesc(e.target.value)}
                />
              </label>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                Publicar trilha
              </button>
            </form>
          </div>

          <div className="card stack">
            <h2 style={{ margin: 0 }}>Trilhas registradas</h2>
            <div className="grid grid-2">
              {workspace.tracks.map((track) => (
                <article key={track.id} className="card stack">
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <strong>{track.title}</strong>
                    <span className="pill-badge info">{track.status}</span>
                  </div>
                  <span className="muted" style={{ fontSize: '0.88rem' }}>
                    {track.category.name} • slug: <code>{track.slug}</code>
                  </span>
                </article>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'pills' && workspace && (
        <div className="stack">
          <form onSubmit={handleCreatePill} className="card stack">
            <h2 className="row" style={{ margin: 0 }}>
              <Sparkles size={18} aria-hidden="true" /> Nova Publicação Editorial — Pílulas do Conhecimento
            </h2>
            <div className="edu-form-grid">
              <label className="stack" style={{ gap: '0.3rem' }}>
                <span>Título</span>
                <input
                  className="input"
                  required
                  value={pillTitle}
                  onChange={(e) => setPillTitle(e.target.value)}
                />
              </label>
              <label className="stack" style={{ gap: '0.3rem' }}>
                <span>Slug único</span>
                <input
                  className="input"
                  required
                  value={pillSlug}
                  onChange={(e) => setPillSlug(e.target.value)}
                />
              </label>
              <label className="stack" style={{ gap: '0.3rem' }}>
                <span>Subtítulo / chamada</span>
                <input
                  className="input"
                  value={pillSubtitle}
                  onChange={(e) => setPillSubtitle(e.target.value)}
                />
              </label>
              <label className="stack" style={{ gap: '0.3rem' }}>
                <span>Autoria</span>
                <input
                  className="input"
                  value={pillAuthor}
                  onChange={(e) => setPillAuthor(e.target.value)}
                />
              </label>
              <label className="stack" style={{ gap: '0.3rem' }}>
                <span>Categoria LUME / tema</span>
                <select
                  className="input"
                  value={pillCategory}
                  onChange={(e) => setPillCategory(e.target.value)}
                >
                  {LEGACY_CATEGORY_OPTIONS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="stack" style={{ gap: '0.3rem' }}>
                <span>Categoria editorial (Revista)</span>
                <select
                  className="input"
                  value={pillEditorialCategoryId}
                  onChange={(e) => setPillEditorialCategoryId(e.target.value)}
                >
                  {workspace.editorialCategories.map((ec) => (
                    <option key={ec.id} value={ec.id}>
                      {ec.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="stack" style={{ gap: '0.3rem' }}>
                <span>Formato editorial</span>
                <select
                  className="input"
                  value={pillFormat}
                  onChange={(e) => setPillFormat(e.target.value as EditorialFormat)}
                >
                  {EDITORIAL_FORMAT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="stack" style={{ gap: '0.3rem' }}>
                <span>Tempo estimado de leitura (min)</span>
                <input
                  className="input"
                  type="number"
                  min={1}
                  max={60}
                  value={pillReadMinutes}
                  onChange={(e) => setPillReadMinutes(e.target.value)}
                />
              </label>
              <label className="stack" style={{ gap: '0.3rem' }}>
                <span>Status inicial</span>
                <select
                  className="input"
                  value={pillStatus}
                  onChange={(e) => setPillStatus(e.target.value as PillStatus)}
                >
                  <option value="draft">Rascunho</option>
                  <option value="published">Publicado</option>
                  <option value="archived">Arquivado</option>
                </select>
              </label>
              <label className="stack" style={{ gap: '0.3rem' }}>
                <span>Trilha de Aprendizado conectada</span>
                <select
                  className="input"
                  value={pillRelatedTrackId}
                  onChange={(e) => setPillRelatedTrackId(e.target.value)}
                >
                  <option value="">Sem vínculo específico</option>
                  {workspace.tracks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="stack" style={{ gap: '0.3rem' }}>
              <span>Descrição curta (card da revista)</span>
              <input
                className="input"
                required
                value={pillDesc}
                onChange={(e) => setPillDesc(e.target.value)}
              />
            </label>
            <label className="stack" style={{ gap: '0.3rem' }}>
              <span>Resumo / abertura editorial</span>
              <textarea
                className="input"
                rows={2}
                required
                value={pillSummary}
                onChange={(e) => setPillSummary(e.target.value)}
              />
            </label>
            <div className="edu-form-grid">
              <label className="stack" style={{ gap: '0.3rem' }}>
                <span>Título da seção principal</span>
                <input
                  className="input"
                  required
                  value={pillSectionHeading}
                  onChange={(e) => setPillSectionHeading(e.target.value)}
                />
              </label>
              <label className="stack" style={{ gap: '0.3rem' }}>
                <span>Pergunta de reflexão provocadora</span>
                <input
                  className="input"
                  value={pillReflectionQ}
                  onChange={(e) => setPillReflectionQ(e.target.value)}
                />
              </label>
            </div>
            <label className="stack" style={{ gap: '0.3rem' }}>
              <span>Corpo do artigo / história</span>
              <textarea
                className="input"
                rows={4}
                required
                value={pillSectionBody}
                onChange={(e) => setPillSectionBody(e.target.value)}
              />
            </label>
            <div className="edu-form-grid">
              <label className="stack" style={{ gap: '0.3rem' }}>
                <span>Situação prática cotidiana</span>
                <input
                  className="input"
                  value={pillSituation}
                  onChange={(e) => setPillSituation(e.target.value)}
                />
              </label>
              <label className="stack" style={{ gap: '0.3rem' }}>
                <span>Pequena ação possível</span>
                <input
                  className="input"
                  value={pillAction}
                  onChange={(e) => setPillAction(e.target.value)}
                />
              </label>
            </div>
            <div className="row" style={{ flexWrap: 'wrap', gap: '1.2rem' }}>
              <label className="row" style={{ cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={pillFeatured}
                  onChange={(e) => setPillFeatured(e.target.checked)}
                />
                <span>Destaque editorial na capa</span>
              </label>
              <label className="row" style={{ cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={pillQuizOptional}
                  onChange={(e) => setPillQuizOptional(e.target.checked)}
                />
                <span>Quiz estritamente opcional (nunca bloqueia leitura)</span>
              </label>
            </div>
            <div>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Publicando...' : 'Salvar publicação editorial'}
              </button>
            </div>
          </form>

          <div className="stack">
            <h2>Acervo Editorial ({workspace.pills.length})</h2>
            {workspace.pills.map((pill) => (
              <article key={pill.id} className="card stack">
                <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                  <div>
                    <strong>{pill.title}</strong>
                    <div className="muted" style={{ fontSize: '0.88rem' }}>
                      {pill.editorialCategory?.name ?? 'Geral'} • {pill.editorialFormat} •{' '}
                      {pill.estimatedReadMinutes} min • {pill.authorName}
                    </div>
                  </div>
                  <div className="row" style={{ gap: '0.4rem', flexWrap: 'wrap' }}>
                    {pill.featured && <span className="pill-badge warn">Destaque</span>}
                    <span
                      className={`pill-badge ${pill.status === 'published' ? 'success' : 'info'}`}
                    >
                      {pill.status}
                    </span>
                  </div>
                </div>
                <div className="row" style={{ gap: '0.5rem', flexWrap: 'wrap' }}>
                  {pill.status !== 'published' && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => handleSetPillStatus(pill.id, 'published')}
                    >
                      Publicar
                    </button>
                  )}
                  {pill.status !== 'draft' && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => handleSetPillStatus(pill.id, 'draft')}
                    >
                      Mover para rascunho
                    </button>
                  )}
                  {pill.status !== 'archived' && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => handleSetPillStatus(pill.id, 'archived')}
                    >
                      Arquivar
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
