import { DateTime } from 'luxon';
import { Link } from 'react-router-dom';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../ui/StatusBadge';
import { Button } from '../ui/Button';

export function CalendarDetailModal({ target, timezone, onClose, onRetry, retrying }) {
  if (!target) return null;
  const content = target.contentId || {};
  const dt = target.scheduledAt
    ? DateTime.fromISO(target.scheduledAt, { zone: 'utc' }).setZone(timezone)
    : null;
  const canRetry = ['failed', 'needs_check'].includes(target.status);

  return (
    <Modal open={Boolean(target)} onClose={onClose} title={content.title || 'Scheduled Post'}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-surface-container px-3 py-1 font-label text-label-md capitalize text-on-surface">
              {target.platform}
            </span>
            <StatusBadge status={target.status} />
          </div>
          {dt && (
            <span className="font-mono text-mono-sm text-on-surface-variant">
              {dt.toFormat('MMM d, yyyy · h:mm a')} ({timezone})
            </span>
          )}
        </div>

        <div className="rounded-xl bg-surface-container-low p-3 text-body-md text-on-surface">
          {content.body || 'No body text'}
        </div>

        {target.lastError && (
          <div className="rounded-xl border border-error/30 bg-error-container/50 p-3 text-body-sm text-on-error-container">
            <p className="font-medium">Platform Error</p>
            <p className="mt-0.5">{target.lastError}</p>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <Link
            to={`/studio/${content._id}`}
            className="rounded-full border border-outline-variant px-4 py-2 font-label text-label-md text-on-surface hover:bg-surface-container-low"
          >
            Open in Studio
          </Link>
          {canRetry && (
            <Button onClick={() => onRetry(target._id)} disabled={retrying}>
              {retrying ? 'Retrying...' : 'Retry'}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
