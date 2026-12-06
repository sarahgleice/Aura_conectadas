import { AlertCircle, Inbox, Loader2 } from 'lucide-react';

export function LoadingState({ label = 'Carregando informações...' }: { label?: string }) {
  return (
    <div className="card row" role="status" aria-live="polite">
      <Loader2 size={20} className="aura-spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="alert-box danger stack" role="alert">
      <div className="row">
        <AlertCircle size={20} aria-hidden="true" />
        <strong>Não foi possível carregar</strong>
      </div>
      <p style={{ margin: 0 }}>{message}</p>
      {onRetry && (
        <div>
          <button type="button" className="btn btn-secondary" onClick={onRetry}>
            Tentar novamente
          </button>
        </div>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="card stack" style={{ textAlign: 'center', padding: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <Inbox size={32} aria-hidden="true" />
      </div>
      <h3 style={{ margin: 0 }}>{title}</h3>
      <p className="muted" style={{ margin: 0 }}>
        {description}
      </p>
      {actionLabel && onAction && (
        <div>
          <button type="button" className="btn btn-primary" onClick={onAction}>
            {actionLabel}
          </button>
        </div>
      )}
    </div>
  );
}
