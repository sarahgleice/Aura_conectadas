import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Moon, Sun, User } from 'lucide-react';
import { AccessibilityTrigger } from '../components/AccessibilityPanel';
import { AuraLogo } from '../components/AuraLogo';
import { useAuth } from '../contexts/AuthContext';
import { usePreferences } from '../contexts/PreferencesContext';
import { ApiError } from '../services/api';

export function LoginPage() {
  const { authenticateCredentials, startLoginTransition, loginTransitionPhase } = useAuth();
  const { preferences, updatePreferences } = usePreferences();
  const navigate = useNavigate();

  const [avatarName, setAvatarName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isDarkTheme =
    preferences.themeMode === 'dark' || preferences.themeMode === 'high_contrast_dark';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const authenticatedUser = await authenticateCredentials(avatarName.trim(), password);
      startLoginTransition(authenticatedUser, () => {
        navigate('/dashboard', { replace: true });
      });
    } catch (err) {
      setError(
        err instanceof ApiError ? (err.issues?.[0]?.message ?? err.message) : 'Erro ao tentar entrar.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`login-page${loginTransitionPhase === 'entering' ? ' login-page--exiting' : ''}`}>
      <a className="skip-link" href="#main-content">
        Pular para o formulário de acesso
      </a>

      <section className="login-hero-panel">
        <svg
          className="login-hero-artwork"
          aria-hidden="true"
          viewBox="0 0 640 800"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          <defs>
            <radialGradient id="login-glow-top" cx="78%" cy="14%" r="58%">
              <stop offset="0%" stopColor="var(--login-hero-indigo)" stopOpacity="0.88" />
              <stop offset="52%" stopColor="var(--login-hero-indigo-deep)" stopOpacity="0.35" />
              <stop offset="100%" stopColor="var(--login-hero-navy)" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="login-glow-bottom" cx="80%" cy="82%" r="52%">
              <stop offset="0%" stopColor="var(--login-hero-violet)" stopOpacity="0.52" />
              <stop offset="58%" stopColor="var(--login-hero-indigo)" stopOpacity="0.22" />
              <stop offset="100%" stopColor="var(--login-hero-navy)" stopOpacity="0" />
            </radialGradient>
            <linearGradient
              id="login-ribbon-back"
              x1="330"
              y1="800"
              x2="640"
              y2="420"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="var(--login-hero-indigo)" stopOpacity="0.72" />
              <stop offset="58%" stopColor="var(--login-hero-purple)" stopOpacity="0.62" />
              <stop offset="100%" stopColor="var(--login-hero-lavender)" stopOpacity="0.45" />
            </linearGradient>
            <linearGradient
              id="login-ribbon-mid"
              x1="360"
              y1="800"
              x2="640"
              y2="465"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="var(--login-hero-indigo)" stopOpacity="0.88" />
              <stop offset="55%" stopColor="var(--login-hero-violet)" stopOpacity="0.78" />
              <stop offset="100%" stopColor="var(--login-hero-lavender-soft)" stopOpacity="0.75" />
            </linearGradient>
            <linearGradient
              id="login-ribbon-front"
              x1="400"
              y1="800"
              x2="640"
              y2="515"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="var(--login-hero-indigo-mid)" stopOpacity="0.92" />
              <stop offset="55%" stopColor="var(--login-hero-violet)" stopOpacity="0.85" />
              <stop offset="100%" stopColor="var(--login-hero-lavender-pale)" stopOpacity="0.82" />
            </linearGradient>
            <radialGradient id="login-node-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="var(--login-hero-white)" stopOpacity="0.95" />
              <stop offset="35%" stopColor="var(--login-hero-lavender-pale)" stopOpacity="0.55" />
              <stop offset="100%" stopColor="var(--login-hero-violet)" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="640" height="800" fill="var(--login-hero-navy)" />
          <rect width="640" height="800" fill="url(#login-glow-top)" />
          <rect width="640" height="800" fill="url(#login-glow-bottom)" />

          {/* Orbital arcs in top-right and bottom-right */}
          <circle cx="545" cy="40" r="248" stroke="var(--login-hero-orbit)" strokeWidth="1.15" />
          <circle cx="585" cy="85" r="168" stroke="var(--login-hero-orbit-soft)" strokeWidth="1.1" />
          <circle cx="458" cy="705" r="196" stroke="var(--login-hero-orbit)" strokeWidth="1.15" />
          <circle cx="520" cy="680" r="134" stroke="var(--login-hero-orbit-soft)" strokeWidth="1.05" />

          {/* Flowing layered aurora ribbons inspired by the AURA vortex */}
          <path
            d="M320 820 C338 690, 412 636, 514 590 C578 561, 616 502, 646 426 L660 820 Z"
            fill="url(#login-ribbon-back)"
          />
          <path
            d="M368 820 C392 718, 456 668, 536 606 C586 567, 622 512, 650 452 L660 820 Z"
            fill="url(#login-ribbon-mid)"
          />
          <path
            d="M424 820 C432 710, 492 676, 558 624 C600 590, 628 548, 650 492 L660 820 Z"
            fill="url(#login-ribbon-front)"
          />
          <path
            d="M362 800 C376 706, 444 654, 528 602 C584 567, 618 518, 644 456"
            stroke="var(--login-hero-ribbon-stroke)"
            strokeWidth="1.4"
          />

          {/* Animated glowing orbital nodes along each orbit circumference */}
          <g className="login-orbit-ring login-orbit-ring--1">
            <circle className="login-node-halo" cx="297" cy="40" r="14" fill="url(#login-node-glow)" />
            <circle cx="297" cy="40" r="3.2" fill="var(--login-hero-lavender-mist)" />

            <circle className="login-node-halo" cx="369.6" cy="215.4" r="18" fill="url(#login-node-glow)" />
            <circle cx="369.6" cy="215.4" r="3.8" fill="var(--login-hero-white)" />

            <circle className="login-node-halo" cx="545" cy="288" r="13" fill="url(#login-node-glow)" />
            <circle cx="545" cy="288" r="3" fill="var(--login-hero-lavender-pale)" />
          </g>

          <g className="login-orbit-ring login-orbit-ring--2">
            <circle className="login-node-halo" cx="417" cy="85" r="15" fill="url(#login-node-glow)" />
            <circle cx="417" cy="85" r="3.4" fill="var(--login-hero-lavender-mist)" />

            <circle className="login-node-halo" cx="466.2" cy="203.8" r="26" fill="url(#login-node-glow)" />
            <circle cx="466.2" cy="203.8" r="5.2" fill="var(--login-hero-white)" />

            <circle className="login-node-halo" cx="585" cy="253" r="14" fill="url(#login-node-glow)" />
            <circle cx="585" cy="253" r="3.2" fill="var(--login-hero-lavender-pale)" />
          </g>

          <g className="login-orbit-ring login-orbit-ring--3">
            <circle className="login-node-halo" cx="596.6" cy="566.4" r="24" fill="url(#login-node-glow)" />
            <circle cx="596.6" cy="566.4" r="5" fill="var(--login-hero-white)" />

            <circle className="login-node-halo" cx="458" cy="509" r="15" fill="url(#login-node-glow)" />
            <circle cx="458" cy="509" r="3.4" fill="var(--login-hero-lavender-mist)" />

            <circle className="login-node-halo" cx="262" cy="705" r="14" fill="url(#login-node-glow)" />
            <circle cx="262" cy="705" r="3" fill="var(--login-hero-lavender-pale)" />
          </g>

          <g className="login-orbit-ring login-orbit-ring--4">
            <circle className="login-node-halo" cx="425.2" cy="585.2" r="14" fill="url(#login-node-glow)" />
            <circle cx="425.2" cy="585.2" r="3.2" fill="var(--login-hero-lavender-mist)" />

            <circle className="login-node-halo" cx="614.8" cy="585.2" r="16" fill="url(#login-node-glow)" />
            <circle cx="614.8" cy="585.2" r="3.6" fill="var(--login-hero-white)" />

            <circle className="login-node-halo" cx="520" cy="814" r="14" fill="url(#login-node-glow)" />
            <circle cx="520" cy="814" r="3" fill="var(--login-hero-lavender-pale)" />
          </g>
        </svg>

        <div className="login-hero-content">
          <p className="login-hero-eyebrow">PLATAFORMA INTELIGENTE PARA A AUTONOMIA FEMININA</p>

          <h1 className="login-hero-title">
            <span className="login-hero-title-light">A independência</span>
            <span className="login-hero-title-accent">que você precisa.</span>
          </h1>

          <p className="login-hero-description">
            Conhecimento e inteligência artificial para ajudar você a reconhecer ameaças, tomar
            decisões e conquistar mais autonomia.
          </p>
        </div>
      </section>

      <main id="main-content" tabIndex={-1} className="login-form-panel">
        <div className="login-topbar">
          <AccessibilityTrigger variant="compact" />
          <button
            type="button"
            className="login-theme-pill"
            aria-label={isDarkTheme ? 'Ativar tema claro' : 'Ativar tema escuro'}
            aria-pressed={isDarkTheme}
            onClick={() => void updatePreferences({ themeMode: isDarkTheme ? 'light' : 'dark' })}
          >
            <span
              className={`login-theme-pill-thumb ${isDarkTheme ? 'is-dark' : ''}`}
              aria-hidden="true"
            />
            <span className={`login-theme-pill-icon ${!isDarkTheme ? 'is-active' : ''}`}>
              <Sun size={15} aria-hidden="true" />
            </span>
            <span className={`login-theme-pill-icon ${isDarkTheme ? 'is-active' : ''}`}>
              <Moon size={15} aria-hidden="true" />
            </span>
          </button>
        </div>

        <div className="login-form-container">
          <div className="login-brand-header">
            <AuraLogo
              variant="full"
              size={38}
              tone={isDarkTheme ? 'light' : 'dark'}
              alt="AURA"
            />
          </div>

          <h2 className="login-form-title">Acesse sua conta</h2>
          <p className="login-form-subtitle">
            Entre para continuar sua jornada de conhecimento e autonomia.
          </p>

          {error && (
            <div className="alert-box danger" role="alert" style={{ marginBottom: '1rem' }}>
              {error}
            </div>
          )}

          <form className="login-form" onSubmit={(e) => void handleSubmit(e)}>
            <div className="login-field">
              <label className="login-label" htmlFor="login-avatar">
                Nome de avatar
              </label>
              <div className="login-input-wrap">
                <User className="login-input-icon" size={18} aria-hidden="true" />
                <input
                  id="login-avatar"
                  className="login-input"
                  type="text"
                  autoComplete="username"
                  placeholder="Seu nome de avatar"
                  value={avatarName}
                  onChange={(e) => setAvatarName(e.target.value)}
                  aria-invalid={Boolean(error)}
                  required
                />
              </div>
            </div>

            <div className="login-field">
              <label className="login-label" htmlFor="login-password">
                Senha
              </label>
              <div className="login-input-wrap">
                <Lock className="login-input-icon" size={18} aria-hidden="true" />
                <input
                  id="login-password"
                  className="login-input login-input--with-action"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Sua senha"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={Boolean(error)}
                  required
                />
                <button
                  type="button"
                  className="login-password-toggle"
                  aria-label={showPassword ? 'Ocultar caracteres' : 'Exibir caracteres'}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? (
                    <EyeOff size={18} aria-hidden="true" />
                  ) : (
                    <Eye size={18} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div className="login-forgot-row">
              <Link className="login-forgot-link" to="/recovery">
                Esqueci minha senha
              </Link>
            </div>

            <button
              type="submit"
              className="login-submit-btn"
              disabled={submitting || loginTransitionPhase !== 'idle'}
            >
              <span>{submitting ? 'Entrando...' : 'Entrar'}</span>
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </form>

          <p className="login-signup-prompt">
            Ainda não tem conta?{' '}
            <Link className="login-signup-link" to="/register">
              Criar conta
            </Link>
          </p>

          <div className="login-secondary-links">
            <Link to="/modules/protection-center">
              Preciso de ajuda agora — acessar Central de Proteção sem cadastro
            </Link>
            <Link to="/">Voltar à página inicial da AURA</Link>
          </div>
        </div>
      </main>
    </div>
  );
}
