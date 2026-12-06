import { Link } from 'react-router-dom';
import { BookOpen, Bot, ShieldCheck } from 'lucide-react';

interface ModulePreviewPageProps {
  title: string;
  subtitle: string;
  statusLabel: string;
  purpose: string;
  howItWillWork: string[];
  practicalNow: string[];
  relatedPillCategoryLabel?: string;
}

export function ModulePreviewPage({
  title,
  subtitle,
  statusLabel,
  purpose,
  howItWillWork,
  practicalNow,
  relatedPillCategoryLabel,
}: ModulePreviewPageProps) {
  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div className="page-header">
        <div>
          <span className="pill-badge warning">{statusLabel}</span>
          <h1 className="page-title" style={{ marginTop: '0.5rem' }}>
            {title}
          </h1>
          <p className="page-subtitle">{subtitle}</p>
        </div>
        <div className="row">
          <Link to="/pills" className="btn btn-primary">
            <BookOpen size={17} aria-hidden="true" />
            <span>Explorar Pílulas</span>
          </Link>
          <Link to="/agent" className="btn btn-secondary">
            <Bot size={17} aria-hidden="true" />
            <span>Conversar com Agente</span>
          </Link>
        </div>
      </div>

      <div className="card card-highlight stack">
        <div className="row">
          <ShieldCheck size={20} aria-hidden="true" />
          <strong>Propósito deste módulo na arquitetura AURA</strong>
        </div>
        <p style={{ margin: 0 }}>{purpose}</p>
        {relatedPillCategoryLabel && (
          <p className="muted" style={{ margin: 0, fontSize: '0.92rem' }}>
            Tema já disponível nas Pílulas do Conhecimento: <strong>{relatedPillCategoryLabel}</strong>
          </p>
        )}
      </div>

      <div className="grid grid-2">
        <section className="card stack">
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Estrutura prevista para o módulo</h2>
          <ul style={{ margin: 0, paddingLeft: '1.2rem' }} className="stack">
            {howItWillWork.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="card stack">
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>O que você já pode fazer hoje</h2>
          <ul style={{ margin: 0, paddingLeft: '1.2rem' }} className="stack">
            {practicalNow.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
