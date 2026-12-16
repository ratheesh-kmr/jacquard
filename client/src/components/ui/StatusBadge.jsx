const STYLES = {
  draft: 'bg-surface-container text-on-surface-variant',
  in_review: 'bg-warning-container text-warning',
  approved: 'bg-emerald-soft text-primary',
  scheduled: 'bg-indigo-50 text-tertiary',
  publishing: 'bg-indigo-50 text-tertiary',
  published: 'bg-success-container text-success',
  partially_published: 'bg-warning-container text-warning',
  failed: 'bg-error-container text-error',
  active: 'bg-success-container text-success',
  connected: 'bg-success-container text-success',
  expired: 'bg-warning-container text-warning',
  revoked: 'bg-error-container text-error',
  disconnected: 'bg-surface-container text-muted-slate',
  inactive: 'bg-surface-container text-muted-slate',
};

export function StatusBadge({ status }) {
  const key = String(status || 'draft').toLowerCase();
  const label = key.replace(/_/g, ' ');
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
        STYLES[key] || STYLES.draft
      }`}
    >
      {label}
    </span>
  );
}
