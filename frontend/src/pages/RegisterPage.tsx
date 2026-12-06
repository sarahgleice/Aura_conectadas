import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Copy, KeyRound, UserPlus } from 'lucide-react';
import { AccessibilityTrigger } from '../components/AccessibilityPanel';
import { AuraLogo } from '../components/AuraLogo';
import { useAuth } from '../contexts/AuthContext';
import { ApiError } from '../services/api';
import type { PublicUser } from '../types/aura';

export function RegisterPage() {
  const { register, finalizeRegistration } = useAuth();
  const navigate = useNavigate();

  const [avatarName, setAvatarName] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [pendingUser, setPendingUser] = useState<PublicUser | null>(null);
  const [recoveryKey, setRecoveryKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmedSaved, setConfirmedSaved] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const result = await register(avatarName, password);
      setPendingUser(result.user);
      setRecoveryKey(result.recoveryKey);
    } catch (err) {
      if (err instanceof ApiError) {
        const firstIssue = err.issues?.[0]?.message;
        setError(firstIssue ?? err.message);
      } else {
        setError('Não foi possível criar a conta.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyKey = async () => {
    if (!recoveryKey) return;
    try {
      await navigator.clipboard.writeText(recoveryKey);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const handleContinue = () => {
    if (!pendingUser || !confirmedSaved) return;
    setRecoveryKey(null);
    finalizeRegistration(pendingUser);
    navigate('/dashboard');
  };

  return (
    <div className="auth-wrapper">
      <a className="skip-link" href="#main-content">
        Pular para o formulário de cadastro
      </a>
      <section className="auth-brand-panel">
        <div className="aura-brand-lockup">
          <AuraLogo variant="full" size={44} alt="AURA" />
          <span className="aura-brand-subtitle" style={{ fontSize: '0.85rem' }}>
            Privacidade desde o início
          </span>
        </div>

        <div className="stack" style={{ maxWidth: '460px' }}>
          <h1 style={{ fontSize: '2.1rem', margin: 0, lineHeight: 1.2 }}>
            Crie sua conta apenas com um nome de avatar exclusivo.
          </h1>
          <p className="hero-lead" style={{ margin: 0 }}>
            Sem e-mail, telefone ou CPF. Ao concluir o cadastro, você receberá uma chave pessoal de
            recuperação exibida uma única vez.
          </p>
        </div>

        <p className="hero-caption" style={{ margin: 0 }}>
          A chave é sua e não pode ser recuperada pela plataforma se for perdida.
        </p>
      </section>

      <main id="main-content" tabIndex={-1} className="auth-form-panel">
        <div className="auth-topbar">
          <AccessibilityTrigger variant="compact" />
        </div>
        <div className="auth-card stack">
          {!recoveryKey ? (
            <>
              <div>
                <h2 style={{ margin: 0 }}>Criar conta</h2>
                <p className="muted" style={{ margin: '0.35rem 0 0' }}>
                  Escolha um avatar (3 a 30 caracteres) e uma senha segura.
                </p>
              </div>

              {error && (
                <div className="alert-box danger" role="alert">
                  {error}
                </div>
              )}

              <form className="stack" onSubmit={(e) => void handleSubmit(e)}>
                <div className="field">
                  <label htmlFor="reg-avatar">Nome de avatar</label>
                  <input
                    id="reg-avatar"
                    className="input"
                    type="text"
                    placeholder="ex.: clara.digital"
                    value={avatarName}
                    onChange={(e) => setAvatarName(e.target.value)}
                    minLength={3}
                    maxLength={30}
                    required
                  />
                  <span className="muted" style={{ fontSize: '0.82rem' }}>
                    Letras, números, ponto, hífen ou sublinhado. Maiúsculas são normalizadas.
                  </span>
                </div>

                <div className="field">
                  <label htmlFor="reg-password">Senha</label>
                  <input
                    id="reg-password"
                    className="input"
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={8}
                    required
                  />
                  <span className="muted" style={{ fontSize: '0.82rem' }}>
                    Mínimo de 8 caracteres, com pelo menos uma letra e um número.
                  </span>
                </div>

                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  <UserPlus size={18} aria-hidden="true" />
                  <span>{submitting ? 'Criando conta...' : 'Criar conta'}</span>
                </button>
              </form>

              <div className="stack" style={{ gap: '0.4rem', fontSize: '0.92rem' }}>
                <Link to="/login">Já possui conta? Entrar</Link>
                <Link to="/modules/protection-center">
                  Preciso de ajuda agora — Central de Proteção sem cadastro
                </Link>
              </div>
            </>
          ) : (
            <div className="stack" aria-live="polite">
              <div className="row">
                <KeyRound size={22} aria-hidden="true" />
                <h2 style={{ margin: 0 }}>Guarde sua chave de recuperação</h2>
              </div>

              <div className="alert-box warning">
                <strong>Exibição única:</strong> esta chave não poderá ser recuperada pela AURA se
                você perdê-la. Copie e guarde em local seguro antes de sair desta tela.
              </div>

              <div className="recovery-key-box" data-testid="recovery-key-display">
                {recoveryKey}
              </div>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => void handleCopyKey()}
              >
                {copied ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
                <span>{copied ? 'Chave copiada!' : 'Copiar chave de recuperação'}</span>
              </button>

              <label className="row" style={{ cursor: 'pointer', alignItems: 'flex-start' }}>
                <input
                  type="checkbox"
                  checked={confirmedSaved}
                  onChange={(e) => setConfirmedSaved(e.target.checked)}
                  style={{ width: '20px', height: '20px', marginTop: '2px' }}
                />
                <span>
                  Confirmo que copiei e guardei minha chave pessoal de recuperação em local seguro.
                </span>
              </label>

              <button
                type="button"
                className="btn btn-primary"
                disabled={!confirmedSaved}
                onClick={handleContinue}
              >
                Continuar para a AURA
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
