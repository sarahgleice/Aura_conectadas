import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ClipboardCheck, HelpCircle } from 'lucide-react';
import { ErrorState, LoadingState } from '../components/StateFeedback';
import { ApiError, apiRequest } from '../services/api';
import type { KnowledgePillDetail, QuizSubmitResult } from '../types/aura';

export function PillQuizPage() {
  const { pillId } = useParams<{ pillId: string }>();
  const [pill, setPill] = useState<KnowledgePillDetail | null>(null);
  const [answers, setAnswers] = useState<Record<string, 'A' | 'B' | 'C'>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<QuizSubmitResult | null>(null);

  const loadQuiz = useCallback(async () => {
    if (!pillId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{ pill: KnowledgePillDetail }>(`/knowledge/pills/${pillId}`);
      setPill(res.pill);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao carregar quiz.');
    } finally {
      setLoading(false);
    }
  }, [pillId]);

  useEffect(() => {
    setResult(null);
    setAnswers({});
    void loadQuiz();
  }, [loadQuiz]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!pill) return;

    const payloadAnswers = pill.questions.map((q) => ({
      questionId: q.id,
      selectedOptionKey: answers[q.id],
    }));

    if (payloadAnswers.some((a) => !a.selectedOptionKey)) {
      setError(
        `Selecione uma alternativa para todas as ${pill.questions.length} perguntas antes de enviar.`
      );
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const submitResult = await apiRequest<QuizSubmitResult>(
        `/knowledge/pills/${pill.id}/quiz/submit`,
        {
          method: 'POST',
          body: JSON.stringify({ answers: payloadAnswers }),
        }
      );
      setResult(submitResult);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Não foi possível enviar o quiz.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState label="Carregando perguntas do quiz..." />;
  if (error && !pill) return <ErrorState message={error} onRetry={() => void loadQuiz()} />;
  if (!pill) return null;

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <Link to={`/pills/${pill.id}`} className="btn btn-outline">
          <ArrowLeft size={16} />
          <span>Voltar para a Pílula</span>
        </Link>
        <span className="pill-badge">{pill.categoryLabel}</span>
      </div>

      <div className="card stack">
        <div className="row">
          <HelpCircle size={22} />
          <h1 className="page-title" style={{ fontSize: '1.5rem' }}>
            Quiz de Compreensão — {pill.title}
          </h1>
        </div>
        <p className="muted" style={{ margin: 0 }}>
          Este quiz verifica compreensão do tema e oferece explicação para cada resposta. Ele não
          é uma prova definitiva de autonomia.
        </p>

        {error && (
          <div className="alert-box danger" role="alert">
            {error}
          </div>
        )}

        <form className="stack" onSubmit={(e) => void handleSubmit(e)}>
          {pill.questions.map((q, index) => (
            <fieldset
              key={q.id}
              className="alert-box stack"
              style={{ border: '1px solid var(--aura-border)' }}
            >
              <legend style={{ fontWeight: 700, padding: '0 0.4rem' }}>
                Pergunta {index + 1} de {pill.questions.length}
              </legend>
              <p style={{ margin: '0.25rem 0 0.5rem', fontWeight: 600 }}>{q.prompt}</p>
              <div className="stack" style={{ gap: '0.5rem' }}>
                {q.options.map((opt) => (
                  <label
                    key={opt.key}
                    className="row"
                    style={{ cursor: 'pointer', alignItems: 'flex-start' }}
                  >
                    <input
                      type="radio"
                      name={`question-${q.id}`}
                      value={opt.key}
                      checked={answers[q.id] === opt.key}
                      onChange={() =>
                        setAnswers((prev) => ({
                          ...prev,
                          [q.id]: opt.key,
                        }))
                      }
                      style={{ width: '20px', height: '20px', marginTop: '2px' }}
                    />
                    <span>
                      <strong>{opt.key})</strong> {opt.label}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}

          <div>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <ClipboardCheck size={18} />
              <span>{submitting ? 'Avaliando respostas...' : 'Enviar respostas'}</span>
            </button>
          </div>
        </form>
      </div>

      {result && (
        <section className="card stack" aria-live="polite">
          <div className={`alert-box ${result.passed ? 'success' : 'warning'} stack`}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <strong style={{ fontSize: '1.1rem' }}>
                {result.passed ? 'Compreensão validada!' : 'Vale revisar alguns pontos'}
              </strong>
              <span className="pill-badge">
                {result.correctCount} / {result.totalQuestions} acertos ({result.scorePercent}%)
              </span>
            </div>
            <div>
              Pontuação recebida nesta tentativa: <strong>+{result.pointsAwarded} pts</strong>{' '}
              (Total: {result.totalUserPoints} pts) • Hierarquia atual:{' '}
              <strong>{result.currentHierarchy.title}</strong>
            </div>
            {result.reviewRecommendation && (
              <p style={{ margin: 0 }}>{result.reviewRecommendation}</p>
            )}
            {result.adaptiveRecommendation && (
              <div className="alert-box info stack" style={{ gap: '0.45rem' }}>
                <strong>{result.adaptiveRecommendation.headline}</strong>
                <span>{result.adaptiveRecommendation.guidance}</span>
                {result.adaptiveRecommendation.recommendMentoria && (
                  <div>
                    <Link to="/agent" className="btn btn-primary">
                      Conversar com a Mentoria AURA
                    </Link>
                  </div>
                )}
              </div>
            )}
            {result.newlyEarnedBadges.length > 0 && (
              <div>
                Novas medalhas conquistadas:{' '}
                <strong>{result.newlyEarnedBadges.map((b) => b.name).join(', ')}</strong>
              </div>
            )}
          </div>

          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Feedback por pergunta</h2>
          <div className="stack">
            {result.questionFeedback.map((item) => (
              <div
                key={item.questionId}
                className={`alert-box ${item.isCorrect ? 'success' : 'warning'} stack`}
                style={{ gap: '0.4rem' }}
              >
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <strong>{item.prompt}</strong>
                  <span className="pill-badge">
                    {item.isCorrect ? (
                      <>
                        <CheckCircle2 size={14} /> Alternativa {item.selectedOptionKey}
                      </>
                    ) : (
                      `Alternativa ${item.selectedOptionKey} — Revisar`
                    )}
                  </span>
                </div>
                <p style={{ margin: 0 }}>{item.feedback}</p>
              </div>
            ))}
          </div>

          <div className="row">
            <Link to={`/pills/${pill.id}`} className="btn btn-secondary">
              Reler Pílula
            </Link>
            <Link to="/hierarchy" className="btn btn-primary">
              Ver Hierarquia e Evolução
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
