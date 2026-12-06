import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  GraduationCap,
  Heart,
  HelpCircle,
  Lock,
  Share2,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { ErrorState, LoadingState } from '../components/StateFeedback';
import { ApiError, apiRequest } from '../services/api';
import type { KnowledgePillDetail } from '../types/aura';

interface QuizSubmitResponse {
  passed: boolean;
  scorePercent: number;
  correctCount: number;
  totalQuestions: number;
  pointsAwarded: number;
  reviewRecommendation: string | null;
  adaptiveRecommendation?: {
    tier: string;
    message: string;
    recommendMentoria: boolean;
  };
  questionFeedback: Array<{
    questionId: string;
    isCorrect: boolean;
    feedback: string;
  }>;
}

export function PillDetailPage() {
  const { pillId } = useParams<{ pillId: string }>();
  const [pill, setPill] = useState<KnowledgePillDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [readPercent, setReadPercent] = useState(15);
  const lastSentPercentRef = useRef(0);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [readDoneNotice, setReadDoneNotice] = useState<string | null>(null);

  // Reflexão privada
  const [reflectionText, setReflectionText] = useState('');
  const [useful, setUseful] = useState<boolean | null>(null);
  const [savingReflection, setSavingReflection] = useState(false);
  const [reflectionNotice, setReflectionNotice] = useState<string | null>(null);

  // Quiz opcional
  const [showQuiz, setShowQuiz] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [quizResult, setQuizResult] = useState<QuizSubmitResponse | null>(null);
  const [quizError, setQuizError] = useState<string | null>(null);

  const sendAccessProgress = useCallback(
    async (percent: number) => {
      if (!pillId) return;
      const clamped = Math.max(10, Math.min(100, Math.round(percent)));
      if (clamped <= lastSentPercentRef.current && clamped !== 100) return;
      lastSentPercentRef.current = clamped;
      try {
        await apiRequest(`/knowledge/pills/${pillId}/access`, {
          method: 'POST',
          body: JSON.stringify({ readProgressPercent: clamped }),
        });
      } catch {
        // registro silencioso de progresso de leitura
      }
    },
    [pillId]
  );

  const loadDetail = useCallback(async () => {
    if (!pillId) return;
    setLoading(true);
    setError(null);
    lastSentPercentRef.current = 0;
    try {
      const res = await apiRequest<{ pill: KnowledgePillDetail }>(`/knowledge/pills/${pillId}`);
      setPill(res.pill);
      setReflectionText(res.pill.privateReflection ?? '');
      setUseful(res.pill.usefulVote ?? null);
      void sendAccessProgress(15);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Não foi possível carregar esta publicação.');
    } finally {
      setLoading(false);
    }
  }, [pillId, sendAccessProgress]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - window.innerHeight;
      if (scrollable <= 0) {
        setReadPercent(100);
        void sendAccessProgress(100);
        return;
      }
      const pct = Math.min(100, Math.max(15, Math.round((window.scrollY / scrollable) * 100)));
      setReadPercent(pct);
      if (pct >= 95 && lastSentPercentRef.current < 100) {
        void sendAccessProgress(100);
      } else if (pct >= 55 && lastSentPercentRef.current < 55) {
        void sendAccessProgress(55);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [sendAccessProgress]);

  const handleToggleFavorite = async () => {
    if (!pill) return;
    try {
      const res = await apiRequest<{ isFavorite: boolean }>(
        `/knowledge/pills/${pill.id}/favorite`,
        { method: 'POST', body: JSON.stringify({}) }
      );
      setPill((prev) => (prev ? { ...prev, isFavorite: res.isFavorite } : prev));
    } catch {
      // mantém estado em erro transitório
    }
  };

  const handleShare = async () => {
    if (!pill) return;
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: pill.title,
          text: pill.subtitle ?? pill.description,
          url,
        });
        setShareFeedback('Link compartilhado.');
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        setShareFeedback('Link da publicação copiado para a área de transferência.');
      }
    } catch {
      setShareFeedback('Você pode copiar o link diretamente da barra do navegador.');
    }
  };

  const handleMarkRead = async () => {
    if (!pill) return;
    try {
      const res = await apiRequest<{ pointsAwarded: number }>(`/knowledge/pills/${pill.id}/read`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setReadPercent(100);
      await sendAccessProgress(100);
      setReadDoneNotice(
        res.pointsAwarded > 0
          ? `Leitura concluída! +${res.pointsAwarded} pontos registrados no seu percurso.`
          : 'Leitura registrada no seu histórico.'
      );
      setPill((prev) => (prev ? { ...prev, isRead: true } : prev));
    } catch (err) {
      setReadDoneNotice(
        err instanceof ApiError ? err.message : 'Não foi possível registrar a conclusão.'
      );
    }
  };

  const handleSaveReflection = async (e: FormEvent) => {
    e.preventDefault();
    if (!pill) return;
    setSavingReflection(true);
    setReflectionNotice(null);
    try {
      const res = await apiRequest<{ privacyNotice: string }>(
        `/knowledge/pills/${pill.id}/reflection`,
        {
          method: 'PUT',
          body: JSON.stringify({
            reflection: reflectionText.trim() || null,
            useful,
          }),
        }
      );
      setReflectionNotice(res.privacyNotice);
    } catch (err) {
      setReflectionNotice(
        err instanceof ApiError ? err.message : 'Erro ao salvar sua reflexão privada.'
      );
    } finally {
      setSavingReflection(false);
    }
  };

  const handleQuizSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!pill) return;
    setQuizError(null);
    const payloadAnswers = pill.questions
      .filter((q) => answers[q.id])
      .map((q) => ({ questionId: q.id, selectedOptionKey: answers[q.id]! }));

    if (payloadAnswers.length < pill.questions.length) {
      setQuizError('Responda todas as perguntas do quiz opcional antes de enviar.');
      return;
    }

    setSubmittingQuiz(true);
    try {
      const res = await apiRequest<QuizSubmitResponse>(`/knowledge/pills/${pill.id}/quiz/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers: payloadAnswers }),
      });
      setQuizResult(res);
    } catch (err) {
      setQuizError(err instanceof ApiError ? err.message : 'Não foi possível enviar o quiz.');
    } finally {
      setSubmittingQuiz(false);
    }
  };

  if (loading && !pill) return <LoadingState label="Abrindo publicação editorial..." />;
  if (error || !pill) return <ErrorState message={error ?? 'Publicação não encontrada.'} onRetry={loadDetail} />;

  return (
    <article className="editorial-article-shell stack" style={{ gap: '1.5rem' }}>
      {/* Barra fixa de progresso de leitura */}
      <div className="reading-progress-sticky stack" style={{ gap: '0.4rem' }}>
        <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
          <Link to="/pills" className="btn btn-secondary">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Voltar para a revista</span>
          </Link>
          <div className="row" style={{ gap: '0.5rem', flexWrap: 'wrap' }}>
            <span className="muted" style={{ fontSize: '0.85rem' }}>
              Progresso de leitura: <strong>{readPercent}%</strong>
            </span>
            <button
              type="button"
              className="btn btn-secondary"
              aria-pressed={Boolean(pill.isFavorite)}
              onClick={() => void handleToggleFavorite()}
            >
              <Heart size={15} aria-hidden="true" />
              <span>{pill.isFavorite ? 'Favorito' : 'Favoritar'}</span>
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => void handleShare()}>
              <Share2 size={15} aria-hidden="true" />
              <span>Compartilhar</span>
            </button>
          </div>
        </div>
        <div className="progress-track" aria-label="Progresso de leitura">
          <div className="progress-fill" style={{ width: `${readPercent}%` }} />
        </div>
      </div>

      {shareFeedback && (
        <div className="alert-box" role="status">
          {shareFeedback}
        </div>
      )}

      {/* Cabeçalho Editorial */}
      <header className="editorial-cover-hero">
        <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
          <span className="editorial-kicker">
            <Sparkles size={15} aria-hidden="true" />
            <span>{pill.editorialCategory?.name ?? pill.categoryLabel}</span>
          </span>
          <span className="pill-badge hero-badge">
            <Clock size={14} aria-hidden="true" />
            <span>{pill.estimatedReadMinutes} min de leitura</span>
          </span>
        </div>

        <h1 className="page-title" style={{ margin: 0, lineHeight: 1.2 }}>
          {pill.title}
        </h1>
        {pill.subtitle && (
          <p className="hero-lead" style={{ margin: 0, fontSize: '1.1rem' }}>
            {pill.subtitle}
          </p>
        )}
        <div className="row" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
          <span className="hero-caption">
            Por {pill.authorName ?? 'Equipe Editorial AURA'}
          </span>
          {pill.publishedAt && (
            <span className="hero-caption">
              • Publicado em {new Date(pill.publishedAt).toLocaleDateString('pt-BR')}
            </span>
          )}
        </div>
      </header>

      {/* Síntese / Resumo editorial */}
      <section className="card stack" style={{ gap: '0.85rem' }}>
        <p style={{ margin: 0, fontSize: '1.08rem', lineHeight: 1.65 }}>{pill.content.summary}</p>
        {pill.highlights &&
          pill.highlights.length > 0 &&
          pill.highlights.map((quote) => (
            <blockquote key={quote} className="editorial-pullquote">
              {quote}
            </blockquote>
          ))}
      </section>

      {/* Seções do artigo */}
      <section className="stack" style={{ gap: '1rem' }} aria-label="Corpo editorial">
        {pill.content.sections.map((section) => (
          <div key={section.heading} className="card stack" style={{ gap: '0.55rem' }}>
            <h2 style={{ margin: 0, fontSize: '1.25rem' }}>{section.heading}</h2>
            <p style={{ margin: 0, lineHeight: 1.7, whiteSpace: 'pre-line' }}>{section.body}</p>
          </div>
        ))}
      </section>

      {/* Sinais, exemplos e orientação prática */}
      {(pill.attentionSignals.length > 0 ||
        pill.everydayExamples.length > 0 ||
        pill.practicalGuidance.length > 0) && (
        <section className="grid grid-2" aria-label="Sinais e orientações práticas">
          {pill.attentionSignals.length > 0 && (
            <div className="card stack">
              <h3 style={{ margin: 0 }}>Sinais para observar</h3>
              <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
                {pill.attentionSignals.map((sig) => (
                  <li key={sig}>{sig}</li>
                ))}
              </ul>
            </div>
          )}
          {pill.practicalGuidance.length > 0 && (
            <div className="card stack">
              <h3 style={{ margin: 0 }}>Caminhos de cuidado</h3>
              <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
                {pill.practicalGuidance.map((guide) => (
                  <li key={guide}>{guide}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Pergunta provocadora, situação prática e pequena ação possível */}
      {(pill.reflectionQuestion || pill.practicalSituation || pill.practicalAction) && (
        <section className="card stack" style={{ gap: '0.85rem' }} aria-label="Reflexão aplicada">
          {pill.reflectionQuestion && (
            <div className="editorial-pullquote">
              <strong>Pergunta provocadora:</strong> {pill.reflectionQuestion}
            </div>
          )}
          {pill.practicalSituation && (
            <div>
              <strong>Situação do cotidiano:</strong>{' '}
              <span className="muted">{pill.practicalSituation}</span>
            </div>
          )}
          {pill.practicalAction && (
            <div>
              <strong>Pequena ação possível:</strong>{' '}
              <span className="muted">{pill.practicalAction}</span>
            </div>
          )}
        </section>
      )}

      {/* Botão simples para concluir leitura sem quiz obrigatório */}
      <section className="card row" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <strong>Concluir leitura</strong>
          <p className="muted" style={{ margin: 0, fontSize: '0.9rem' }}>
            Você pode marcar este artigo como lido sem precisar responder a nenhum teste.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => void handleMarkRead()}>
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{pill.isRead ? 'Leitura concluída' : 'Marcar como lida'}</span>
        </button>
      </section>
      {readDoneNotice && (
        <div className="alert-box" role="status">
          {readDoneNotice}
        </div>
      )}

      {/* Caderno de Reflexão Privada */}
      <section className="editorial-reflection-box stack" style={{ gap: '0.9rem' }}>
        <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Caderno de Reflexão Privada</h2>
          <span className="pill-badge success">
            <Lock size={13} aria-hidden="true" /> 100% Privado
          </span>
        </div>
        <p className="muted" style={{ margin: 0, fontSize: '0.9rem' }}>
          Suas anotações pertencem somente a você. Nunca são publicadas na comunidade nem enviadas
          para indicadores comportamentais ou rankings.
        </p>

        <form onSubmit={handleSaveReflection} className="stack" style={{ gap: '0.75rem' }}>
          <div className="row" style={{ flexWrap: 'wrap', gap: '0.6rem' }}>
            <span>Este conteúdo foi útil para você?</span>
            <button
              type="button"
              className={`btn ${useful === true ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setUseful(true)}
            >
              <ThumbsUp size={15} aria-hidden="true" /> Sim, ajudou
            </button>
            <button
              type="button"
              className={`btn ${useful === false ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setUseful(false)}
            >
              <ThumbsDown size={15} aria-hidden="true" /> Não muito
            </button>
          </div>

          <textarea
            className="input"
            rows={3}
            placeholder="Escreva aqui o que essa leitura despertou em você (opcional e privado)..."
            value={reflectionText}
            onChange={(e) => setReflectionText(e.target.value)}
          />

          <div className="row">
            <button type="submit" className="btn btn-primary" disabled={savingReflection}>
              {savingReflection ? 'Salvando...' : 'Salvar reflexão privada'}
            </button>
          </div>
        </form>

        {reflectionNotice && (
          <div className="alert-box" role="status">
            {reflectionNotice}
          </div>
        )}
      </section>

      {/* Quiz Opcional (não bloqueante) */}
      {pill.questions.length > 0 && (
        <section className="card stack" style={{ gap: '0.9rem' }}>
          <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <div className="stack" style={{ gap: '0.2rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
                Quiz opcional (não obrigatório para concluir a leitura)
              </h2>
              <p className="muted" style={{ margin: 0, fontSize: '0.9rem' }}>
                Quer fixar os conceitos? Responda quando e se quiser.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowQuiz((prev) => !prev)}
            >
              <HelpCircle size={15} aria-hidden="true" />
              <span>{showQuiz ? 'Ocultar quiz' : `Abrir quiz opcional (${pill.questions.length} questões)`}</span>
            </button>
          </div>

          {showQuiz && (
            <form onSubmit={handleQuizSubmit} className="stack" style={{ gap: '1rem' }}>
              {pill.questions.map((q, idx) => (
                <fieldset
                  key={q.id}
                  className="card stack"
                  style={{ gap: '0.5rem', margin: 0 }}
                >
                  <legend style={{ fontWeight: 700 }}>
                    {idx + 1}. {q.prompt}
                  </legend>
                  {q.options.map((opt) => (
                    <label key={opt.key} className="row" style={{ cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name={`q-${q.id}`}
                        value={opt.key}
                        checked={answers[q.id] === opt.key}
                        onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.key }))}
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </fieldset>
              ))}

              {quizError && <div className="alert-box">{quizError}</div>}

              <div>
                <button type="submit" className="btn btn-primary" disabled={submittingQuiz}>
                  {submittingQuiz ? 'Enviando...' : 'Enviar respostas opcionais'}
                </button>
              </div>
            </form>
          )}

          {quizResult && (
            <div className="alert-box stack" style={{ gap: '0.45rem' }}>
              <strong>
                Resultado: {quizResult.correctCount}/{quizResult.totalQuestions} acertos (
                {quizResult.scorePercent}%)
              </strong>
              {quizResult.pointsAwarded > 0 && (
                <span>+{quizResult.pointsAwarded} pontos adicionados!</span>
              )}
              {quizResult.reviewRecommendation && <span>{quizResult.reviewRecommendation}</span>}
              {quizResult.adaptiveRecommendation?.recommendMentoria && (
                <Link to="/agent" className="btn btn-secondary" style={{ width: 'fit-content' }}>
                  Conversar com a Mentoria AURA
                </Link>
              )}
            </div>
          )}
        </section>
      )}

      {/* Integração com Trilhas de Aprendizado */}
      {(pill.relatedTrack || (pill.recommendedCourses && pill.recommendedCourses.length > 0)) && (
        <section className="card stack" style={{ gap: '0.85rem' }} aria-label="Aprofunde em Trilhas">
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
            Aprofunde este tema nas Trilhas de Aprendizado
          </h2>
          {pill.relatedTrack && (
            <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
              <div className="stack" style={{ gap: '0.2rem' }}>
                <strong>{pill.relatedTrack.title}</strong>
                <span className="muted" style={{ fontSize: '0.9rem' }}>
                  Categoria: {pill.relatedTrack.categoryName}
                </span>
              </div>
              <Link to={`/trilhas/${pill.relatedTrack.slug}`} className="btn btn-primary">
                <GraduationCap size={16} aria-hidden="true" />
                <span>Abrir trilha</span>
              </Link>
            </div>
          )}

          {pill.recommendedCourses && pill.recommendedCourses.length > 0 && (
            <div className="grid grid-2">
              {pill.recommendedCourses.map((course) => (
                <Link
                  key={course.id}
                  to={`/trilhas/cursos/${course.id}`}
                  className="card stack"
                  style={{ textDecoration: 'none', gap: '0.25rem' }}
                >
                  <strong>{course.title}</strong>
                  <span className="muted" style={{ fontSize: '0.85rem' }}>
                    {course.platformName}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Leituras relacionadas */}
      {pill.relatedPills && pill.relatedPills.length > 0 && (
        <section className="card stack" style={{ gap: '0.75rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Outras leituras na revista</h2>
          <div className="row" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
            {pill.relatedPills.map((rel) => (
              <Link key={rel.id} to={`/pills/${rel.id}`} className="btn btn-secondary">
                <BookOpen size={15} aria-hidden="true" />
                <span>{rel.title}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
