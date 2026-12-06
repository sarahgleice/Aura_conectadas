import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Bell, CheckCircle2, Clock, Send } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ErrorState, LoadingState } from '../components/StateFeedback';
import { ApiError, apiRequest } from '../services/api';
import type { RemindersOverviewResponse } from '../types/aura';

const PERIOD_LABELS: Record<'morning' | 'afternoon' | 'evening', string> = {
  morning: 'Manhã',
  afternoon: 'Tarde',
  evening: 'Noite',
};

export function RemindersPage() {
  const [data, setData] = useState<RemindersOverviewResponse | null>(null);
  const [morningEnabled, setMorningEnabled] = useState(true);
  const [morningTime, setMorningTime] = useState('09:00');
  const [afternoonEnabled, setAfternoonEnabled] = useState(false);
  const [afternoonTime, setAfternoonTime] = useState('14:30');
  const [eveningEnabled, setEveningEnabled] = useState(true);
  const [eveningTime, setEveningTime] = useState('20:00');
  const [frequency, setFrequency] = useState<'daily' | 'weekdays' | 'three_times_week' | 'weekly'>(
    'daily'
  );
  const [quietHoursStart, setQuietHoursStart] = useState('22:00');
  const [quietHoursEnd, setQuietHoursEnd] = useState('07:00');
  const [paused, setPaused] = useState(false);

  const [generatePeriod, setGeneratePeriod] = useState<'morning' | 'afternoon' | 'evening'>(
    'morning'
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<RemindersOverviewResponse>('/reminders/overview');
      setData(res);
      setMorningEnabled(res.preferences.morningEnabled);
      setMorningTime(res.preferences.morningTime);
      setAfternoonEnabled(res.preferences.afternoonEnabled);
      setAfternoonTime(res.preferences.afternoonTime);
      setEveningEnabled(res.preferences.eveningEnabled);
      setEveningTime(res.preferences.eveningTime);
      setFrequency(res.preferences.frequency);
      setQuietHoursStart(res.preferences.quietHoursStart);
      setQuietHoursEnd(res.preferences.quietHoursEnd);
      setPaused(res.preferences.paused);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao carregar lembretes.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const handleSavePreferences = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await apiRequest<{ message: string }>('/reminders/preferences', {
        method: 'PUT',
        body: JSON.stringify({
          morningEnabled,
          morningTime,
          afternoonEnabled,
          afternoonTime,
          eveningEnabled,
          eveningTime,
          frequency,
          quietHoursStart,
          quietHoursEnd,
          paused,
        }),
      });
      setFeedback(res.message);
      await loadOverview();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao salvar preferências.');
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateReminder = async () => {
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await apiRequest<{ message: string }>('/reminders/generate', {
        method: 'POST',
        body: JSON.stringify({ period: generatePeriod }),
      });
      setFeedback(res.message);
      await loadOverview();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao gerar lembrete interno.');
    } finally {
      setSaving(false);
    }
  };

  const handleMarkViewed = async (logId: string) => {
    setSaving(true);
    setError(null);
    try {
      await apiRequest(`/reminders/logs/${logId}/view`, {
        method: 'PATCH',
        body: JSON.stringify({}),
      });
      await loadOverview();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao marcar como visualizado.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState label="Carregando Lembretes..." />;
  if (error && !data) return <ErrorState message={error} onRetry={() => void loadOverview()} />;
  if (!data) return null;

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div className="page-header">
        <div>
          <div className="row">
            <Bell size={24} aria-hidden="true" />
            <h1 className="page-title">Lembretes de Cuidado e Segurança</h1>
            {data.unreadCount > 0 && (
              <span className="pill-badge warning">{data.unreadCount} não visualizado(s)</span>
            )}
          </div>
          <p className="page-subtitle">
            Configure períodos (manhã, tarde e noite), horários, frequência e horário silencioso
            com conteúdos previamente cadastrados.
          </p>
        </div>
        <Link to="/dashboard" className="btn btn-secondary">
          Ver alertas no Dashboard
        </Link>
      </div>

      <div className="alert-box info" role="note">
        <strong>Escopo de entrega:</strong> {data.deliveryLimitationNotice}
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

      <div className="grid grid-2">
        <section className="card stack">
          <div className="row">
            <Clock size={19} aria-hidden="true" />
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Configurar períodos e horários</h2>
          </div>

          <form className="stack" onSubmit={(e) => void handleSavePreferences(e)}>
            <div className="alert-box row" style={{ justifyContent: 'space-between' }}>
              <label className="row" style={{ cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={morningEnabled}
                  onChange={(e) => setMorningEnabled(e.target.checked)}
                />
                <strong>Manhã</strong>
              </label>
              <input
                aria-label="Horário da manhã"
                type="time"
                className="input"
                style={{ width: '130px' }}
                value={morningTime}
                onChange={(e) => setMorningTime(e.target.value)}
              />
            </div>

            <div className="alert-box row" style={{ justifyContent: 'space-between' }}>
              <label className="row" style={{ cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={afternoonEnabled}
                  onChange={(e) => setAfternoonEnabled(e.target.checked)}
                />
                <strong>Tarde</strong>
              </label>
              <input
                aria-label="Horário da tarde"
                type="time"
                className="input"
                style={{ width: '130px' }}
                value={afternoonTime}
                onChange={(e) => setAfternoonTime(e.target.value)}
              />
            </div>

            <div className="alert-box row" style={{ justifyContent: 'space-between' }}>
              <label className="row" style={{ cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={eveningEnabled}
                  onChange={(e) => setEveningEnabled(e.target.checked)}
                />
                <strong>Noite</strong>
              </label>
              <input
                aria-label="Horário da noite"
                type="time"
                className="input"
                style={{ width: '130px' }}
                value={eveningTime}
                onChange={(e) => setEveningTime(e.target.value)}
              />
            </div>

            <div className="grid grid-2">
              <div>
                <label htmlFor="rem-freq" style={{ fontWeight: 600 }}>
                  Frequência
                </label>
                <select
                  id="rem-freq"
                  className="input"
                  value={frequency}
                  onChange={(e) =>
                    setFrequency(
                      e.target.value as 'daily' | 'weekdays' | 'three_times_week' | 'weekly'
                    )
                  }
                >
                  <option value="daily">Diariamente</option>
                  <option value="weekdays">Dias úteis</option>
                  <option value="three_times_week">3x por semana</option>
                  <option value="weekly">Semanal</option>
                </select>
              </div>
              <label className="alert-box row" style={{ cursor: 'pointer', justifyContent: 'space-between' }}>
                <span>Pausar todos os lembretes</span>
                <input
                  type="checkbox"
                  checked={paused}
                  onChange={(e) => setPaused(e.target.checked)}
                />
              </label>
            </div>

            <div className="grid grid-2">
              <div>
                <label htmlFor="quiet-start" style={{ fontWeight: 600 }}>
                  Início do horário silencioso
                </label>
                <input
                  id="quiet-start"
                  type="time"
                  className="input"
                  value={quietHoursStart}
                  onChange={(e) => setQuietHoursStart(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="quiet-end" style={{ fontWeight: 600 }}>
                  Fim do horário silencioso
                </label>
                <input
                  id="quiet-end"
                  type="time"
                  className="input"
                  value={quietHoursEnd}
                  onChange={(e) => setQuietHoursEnd(e.target.value)}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={saving}>
              Salvar preferências de lembretes
            </button>
          </form>
        </section>

        <section className="card stack">
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
            Gerar e acompanhar lembretes internos
          </h2>
          <p className="muted" style={{ margin: 0 }}>
            Selecione um período para entregar imediatamente um lembrete pré-cadastrado na caixa
            interna e no alerta do Dashboard.
          </p>

          <div className="row">
            <select
              aria-label="Período do lembrete interno"
              className="input"
              style={{ flex: 1 }}
              value={generatePeriod}
              onChange={(e) =>
                setGeneratePeriod(e.target.value as 'morning' | 'afternoon' | 'evening')
              }
            >
              <option value="morning">Manhã</option>
              <option value="afternoon">Tarde</option>
              <option value="evening">Noite</option>
            </select>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={saving}
              onClick={() => void handleGenerateReminder()}
            >
              <Send size={15} aria-hidden="true" />
              <span>Receber lembrete agora</span>
            </button>
          </div>

          <hr style={{ border: 0, borderTop: '1px solid var(--aura-border)', width: '100%' }} />

          <h3 style={{ margin: 0, fontSize: '1.02rem' }}>Histórico de lembretes</h3>
          {data.logs.length === 0 ? (
            <p className="muted" style={{ margin: 0 }}>
              Nenhum lembrete entregue ainda. Clique em "Receber lembrete agora" acima para testar.
            </p>
          ) : (
            <div className="stack">
              {data.logs.map((log) => (
                <div
                  key={log.id}
                  className={`alert-box ${log.viewedAt ? '' : 'warning'} stack`}
                  style={{ gap: '0.4rem' }}
                >
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <span className="pill-badge">{PERIOD_LABELS[log.period]}</span>
                    {log.viewedAt ? (
                      <span className="pill-badge success">
                        <CheckCircle2 size={13} /> Visualizado
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-outline"
                        disabled={saving}
                        onClick={() => void handleMarkViewed(log.id)}
                      >
                        Marcar como visualizado
                      </button>
                    )}
                  </div>
                  <strong>{log.title}</strong>
                  <p style={{ margin: 0 }}>{log.message}</p>
                  <span className="muted" style={{ fontSize: '0.86rem' }}>
                    Dica: {log.actionTip}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
