import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { AuraLogo } from '../components/AuraLogo';
import { useAuth } from '../contexts/AuthContext';
import { ApiError } from '../services/api';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [avatarName, setAvatarName] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await login(avatarName, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao tentar entrar.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <section className="auth-brand-panel">
        <div className="row">
          <AuraLogo size={42} />
          <div>
            <strong style={{ fontSize: '1.25rem', display: 'block' }}>AURA</strong>
            <span style={{ fontSize: '0.85rem', color: '#cfc9ff' }}>
              Inteligência e Autonomia Digital
            </span>
          </div>
        </div>

        <div className="stack" style={{ maxWidth: '460px' }}>
          <h1 style={{ fontSize: '2.2rem', margin: 0, lineHeight: 1.2 }}>
            Sua segurança e autonomia começam com conhecimento e acolhimento.
          </h1>
          <p style={{ color: '#ded9ff', margin: 0 }}>
            Acesse com seu nome de avatar e senha. Não exigimos e-mail, CPF ou telefone para
            proteger sua privacidade.
          </p>
        </div>

        <p style={{ fontSize: '0.85rem', color: '#cfc9ff', margin: 0 }}>
          AURA — Sua inteligência, sua autonomia.
        </p>
      </section>

      <section className="auth-form-panel">
        <div className="auth-card stack">
          <div>
            <h2 style={{ margin: 0 }}>Entrar na AURA</h2>
            <p className="muted" style={{ margin: '0.35rem 0 0' }}>
              Informe seu avatar e sua senha de acesso.
            </p>
          </div>

          {error && (
            <div className="alert-box danger" role="alert">
              {error}
            </div>
          )}

          <form className="stack" onSubmit={(e) => void handleSubmit(e)}>
            <div className="field">
              <label htmlFor="login-avatar">Nome de avatar</label>
              <input
                id="login-avatar"
                className="input"
                type="text"
                autoComplete="username"
                placeholder="ex.: aurora.digital"
                value={avatarName}
                onChange={(e) => setAvatarName(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="login-password">Senha</label>
              <input
                id="login-password"
                className="input"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <LogIn size={18} aria-hidden="true" />
              <span>{submitting ? 'Entrando...' : 'Entrar'}</span>
            </button>
          </form>

          <div className="stack" style={{ gap: '0.4rem', fontSize: '0.92rem' }}>
            <Link to="/register">Ainda não tem conta? Criar conta com avatar</Link>
            <Link to="/recovery">Esqueceu a senha? Recuperar acesso com chave pessoal</Link>
            <Link to="/modules/protection-center">
              Preciso de ajuda agora — acessar Central de Proteção sem cadastro
            </Link>
            <Link to="/">Voltar à página inicial da AURA</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
