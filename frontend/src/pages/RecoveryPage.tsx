import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { AccessibilityTrigger } from '../components/AccessibilityPanel';
import { AuraLogo } from '../components/AuraLogo';
import { ApiError, apiRequest } from '../services/api';

export function RecoveryPage() {
  const [avatarName, setAvatarName] = useState('');
  const [recoveryKey, setRecoveryKey] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setSubmitting(true);

    try {
      const data = await apiRequest<{ message: string }>('/auth/recovery', {
        method: 'POST',
        body: JSON.stringify({ avatarName, recoveryKey, newPassword }),
      });
      setSuccessMessage(data.message);
      setRecoveryKey('');
      setNewPassword('');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.issues?.[0]?.message ?? err.message);
      } else {
        setError('Não foi possível redefinir a senha.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <a className="skip-link" href="#main-content">
        Pular para o formulário de recuperação
      </a>
      <section className="auth-brand-panel">
        <div className="aura-brand-lockup">
          <AuraLogo variant="full" size={42} alt="AURA" />
          <span className="aura-brand-subtitle" style={{ fontSize: '0.85rem' }}>
            Recuperação de Acesso
          </span>
        </div>

        <div className="stack" style={{ maxWidth: '460px' }}>
          <h1 style={{ fontSize: '2rem', margin: 0 }}>
            Redefina sua senha usando seu avatar e chave pessoal.
          </h1>
          <p className="hero-lead" style={{ margin: 0 }}>
            Por segurança, ao redefinir a senha todas as sessões ativas anteriores serão encerradas
            automaticamente.
          </p>
        </div>

        <span className="hero-caption">
          AURA — Proteção criptográfica sem coleta de e-mail ou CPF.
        </span>
      </section>

      <main id="main-content" tabIndex={-1} className="auth-form-panel">
        <div className="auth-topbar">
          <AccessibilityTrigger variant="compact" />
        </div>
        <div className="auth-card stack">
          <div>
            <h2 style={{ margin: 0 }}>Recuperar acesso</h2>
            <p className="muted" style={{ margin: '0.35rem 0 0' }}>
              Informe seu avatar, sua chave pessoal e escolha uma nova senha.
            </p>
          </div>

          {error && (
            <div className="alert-box danger" role="alert">
              {error}
            </div>
          )}

          {successMessage && (
            <div className="alert-box success" role="status">
              <p style={{ margin: 0 }}>{successMessage}</p>
              <div style={{ marginTop: '0.75rem' }}>
                <Link to="/login" className="btn btn-primary">
                  Ir para o Login
                </Link>
              </div>
            </div>
          )}

          <form className="stack" onSubmit={(e) => void handleSubmit(e)}>
            <div className="field">
              <label htmlFor="rec-avatar">Nome de avatar</label>
              <input
                id="rec-avatar"
                className="input"
                type="text"
                value={avatarName}
                onChange={(e) => setAvatarName(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="rec-key">Chave pessoal de recuperação</label>
              <input
                id="rec-key"
                className="input"
                type="text"
                placeholder="AURA-XXXX-XXXX-..."
                value={recoveryKey}
                onChange={(e) => setRecoveryKey(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="rec-password">Nova senha</label>
              <input
                id="rec-password"
                className="input"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={8}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <KeyRound size={18} aria-hidden="true" />
              <span>{submitting ? 'Validando...' : 'Redefinir senha'}</span>
            </button>
          </form>

          <Link to="/login" style={{ fontSize: '0.92rem' }}>
            Voltar para o login
          </Link>
        </div>
      </main>
    </div>
  );
}
