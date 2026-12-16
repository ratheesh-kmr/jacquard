import { AlertTriangle, Inbox, Loader2 } from 'lucide-react';
import { Button } from './Button';

export function LoadingState({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-sm text-on-surface-variant">
      <Loader2 className="h-6 w-6 animate-spin text-primary" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({ title = 'Nothing here yet', description, action }) {
  return (
    <div className="glass-panel flex flex-col items-center justify-center rounded-2xl p-10 text-center">
      <Inbox className="mb-3 h-8 w-8 text-muted-slate" />
      <h3 className="font-display text-base font-medium text-on-surface">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-xs text-on-surface-variant">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message = 'Something went wrong.', onRetry }) {
  return (
    <div className="glass-panel flex flex-col items-center justify-center rounded-2xl border-error/30 p-8 text-center">
      <AlertTriangle className="mb-2 h-7 w-7 text-error" />
      <p className="text-sm font-medium text-on-surface">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
