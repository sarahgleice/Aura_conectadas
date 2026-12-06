import { Link } from 'react-router-dom';
import {
  Accessibility,
  BookOpen,
  Bot,
  LifeBuoy,
  LogIn,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { AuraLogo } from '../components/AuraLogo';
import { usePreferences } from '../contexts/PreferencesContext';

export function WelcomePage() {
  const { preferences, updatePreferences } = usePreferences();

  return (
    <div style={{ minHeight: '100vh', background: 'var(--aura-offwhite)' }}>
      <header
        style={{
          background: 'linear-gradient(135deg, #12112a 0%, #1d1b4b 100%)',
          color: '#fff',
          padding: '1.25rem 1.5rem',
        }}
      >
        <div
          style={{
            maxWidth: '1120px',
            margin: '0 auto',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <div className="row">
            <AuraLogo size={38} />
            <div>
              <strong style={{ fontSize: '1.2rem', display: 'block' }}>AURA</strong>
              <span style={{ fontSize: '0.82rem', color: '#cfc9ff' }}>
                Sua inteligência, sua autonomia • Equipe Atena Lav (Conectadas)
              </span>
            </div>
          </div>

          <div className="row" style={{ flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() =>
                void updatePreferences({
                  contrastMode: preferences.contrastMode === 'high' ? 'normal' : 'high',
                })
              }
            >
              <Accessibility size={16} aria-hidden="true" />
              <span>
                {preferences.contrastMode === 'high' ? 'Contraste padrão' : 'Alto contraste'}
              </span>
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() =>
                void updatePreferences({
                  fontSize: preferences.fontSize === 'large' ? 'medium' : 'large',
                })
              }
            >
              <span>{preferences.fontSize === 'large' ? 'Fonte média' : 'Aumentar fonte'}</span>
            </button>
            <Link to="/login" className="btn btn-secondary">
              <LogIn size={16} aria-hidden="true" />
              <span>Entrar</span>
            </Link>
            <Link to="/register" className="btn btn-primary">
              <UserPlus size={16} aria-hidden="true" />
              <span>Criar conta anônima</span>
            </Link>
          </div>
        </div>
      </header>

      <main
        style={{
          maxWidth: '1120px',
          margin: '0 auto',
          padding: '2rem 1.25rem',
        }}
        className="stack"
      >
        <section className="card card-highlight stack" style={{ gap: '0.9rem' }}>
          <span
            className="pill-badge"
            style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', alignSelf: 'flex-start' }}
          >
            Uma nova perspectiva • Proteção que ensina. Conhecimento que liberta.
          </span>
          <h1 className="page-title" style={{ margin: 0 }}>
            Você não precisa saber que está em risco para encontrar apoio na AURA.
          </h1>
          <p style={{ margin: 0, color: '#ded9ff', maxWidth: '68ch' }}>
            A AURA apoia mulheres na prevenção, identificação de sinais de violência ou fraude
            digital, preservação de evidências e desenvolvimento de autonomia tecnológica — com
            acessibilidade e sem exigir dados pessoais como CPF, telefone ou e-mail.
          </p>
        </section>

        <section className="grid grid-2" aria-label="Jornadas principais">
          <article className="card stack" style={{ justifyContent: 'space-between' }}>
            <div className="stack">
              <span className="pill-badge danger" style={{ alignSelf: 'flex-start' }}>
                Jornada A — Preciso de ajuda agora
              </span>
              <h2 style={{ margin: 0, fontSize: '1.35rem' }}>
                Acesso imediato à Central de Proteção (sem cadastro)
              </h2>
              <p className="muted" style={{ margin: 0 }}>
                Consulte canais oficiais (190, 180, 100, DEAM, SaferNet), saiba como preservar
                evidências digitais e veja orientações práticas diante de exposição íntima,
                ameaças, golpes ou controle — sem criar conta e sem relatar dados pessoais.
              </p>
            </div>
            <div className="row" style={{ flexWrap: 'wrap' }}>
              <Link to="/modules/protection-center" className="btn btn-primary">
                <LifeBuoy size={17} aria-hidden="true" />
                <span>Abrir Central de Proteção agora</span>
              </Link>
              <Link to="/register" className="btn btn-outline">
                <ShieldCheck size={17} aria-hidden="true" />
                <span>Criar avatar para usar Lombadas e Mentoria</span>
              </Link>
            </div>
          </article>

          <article className="card stack" style={{ justifyContent: 'space-between' }}>
            <div className="stack">
              <span className="pill-badge info" style={{ alignSelf: 'flex-start' }}>
                Jornada B — Quero aprender a me proteger
              </span>
              <h2 style={{ margin: 0, fontSize: '1.35rem' }}>
                LUME, Mentoria AURA e evolução por competências
              </h2>
              <p className="muted" style={{ margin: 0 }}>
                Explore pílulas educativas curtas, pratique com quizzes adaptativos de 5 perguntas,
                converse com a Mentoria AURA e evolua pelos níveis Exploradora, Investigadora,
                Estrategista e Autônoma com privacidade total por avatar.
              </p>
            </div>
            <div className="row" style={{ flexWrap: 'wrap' }}>
              <Link to="/register" className="btn btn-primary">
                <BookOpen size={17} aria-hidden="true" />
                <span>Começar no LUME (criar avatar)</span>
              </Link>
              <Link to="/login" className="btn btn-secondary">
                <Bot size={17} aria-hidden="true" />
                <span>Já tenho avatar — entrar</span>
              </Link>
            </div>
          </article>
        </section>

        <section className="card stack">
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
            Compromissos de Privacidade e Acessibilidade
          </h2>
          <div className="grid grid-3">
            <div className="alert-box">
              <strong>Identidade mínima por avatar:</strong> nenhum pedido de CPF, telefone ou
              e-mail. Não exigimos relatos de violência para usar a plataforma.
            </div>
            <div className="alert-box">
              <strong>Sem vigilância externa:</strong> a AURA nunca monitora seu WhatsApp, redes
              sociais ou outros aplicativos do dispositivo.
            </div>
            <div className="alert-box">
              <strong>AURA Inclusive:</strong> suporte a alto contraste, ajuste de fonte,
              espaçamento, linguagem simples e redução de animações.
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
