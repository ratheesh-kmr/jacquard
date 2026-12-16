import { DateTime } from 'luxon';
import { Link } from 'react-router-dom';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../ui/StatusBadge';
import { Button } from '../ui/Button';
import { useAuth } from '../../context/AuthContext';
import { getWorkspaceHome } from '../../../../shared/permissions';
import { formatPlatformLabel } from './CalendarViews';

export function CalendarDetailModal({ target, timezone, onClose, onRetry, retrying }) {
  const { user } = useAuth();
  if (!target) return null;

  const content = target.contentId || {};
  const dt = target.scheduledAt
    ? DateTime.fromISO(target.scheduledAt, { zone: 'utc' }).setZone(timezone)
    : null;
  const canRetry = ['failed', 'needs_check'].includes(target.status);
  const workspaceHome = getWorkspaceHome(user?.role);
  const isMock = String(content._id || '').startsWith('mock-');
  const studioHref = isMock || !content._id ? `${workspaceHome}/studio` : `${workspaceHome}/studio/${content._id}`;

  return (
    <Modal open={Boolean(target)} onClose={onClose} title={content.title || 'Scheduled Post'}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-surface-container px-3 py-1 font-label text-label-md capitalize text-on-surface">
              {formatPlatformLabel(target.platform)}
            </span>
            <StatusBadge status={target.status} />
            <span className="rounded-full bg-emerald-soft px-2.5 py-0.5 font-label text-label-sm text-primary">
              {content.type === 'article' ? 'Blog Article' : 'Social Post'}
            </span>
          </div>
          {dt && (
            <span className="font-mono text-mono-sm text-on-surface-variant">
              {dt.toFormat('MMM d, yyyy · h:mm a')} ({timezone})
            </span>
          )}
        </div>

        {(target.accountId?.handle || target.campaign) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-body-sm text-on-surface-variant">
            {target.accountId?.handle && (
              <span>
                Account: <strong className="font-medium text-on-surface">{target.accountId.name}</strong> ({target.accountId.handle})
              </span>
            )}
            {target.campaign && (
              <span>
                Campaign: <strong className="font-medium text-on-surface">{target.campaign}</strong>
              </span>
            )}
          </div>
        )}

        <div className="rounded-xl bg-surface-container-low p-3.5 text-body-md text-on-surface whitespace-pre-line">
          {content.body || 'No body text'}
        </div>

        {Array.isArray(target.tags) && target.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {target.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-surface-container px-2.5 py-0.5 font-label text-label-sm text-on-surface-variant"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {(target.author || target.approver) && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant/60 pt-3 text-body-sm text-on-surface-variant">
            {target.author && <span>Created by {target.author}</span>}
            {target.approver ? (
              <span>Approved by {target.approver}</span>
            ) : (
              <span>Pending manager approval</span>
            )}
          </div>
        )}

        {target.lastError && (
          <div className="rounded-xl border border-error/30 bg-error-container/50 p-3 text-body-sm text-on-error-container">
            <p className="font-medium">Platform Error</p>
            <p className="mt-0.5">{target.lastError}</p>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <Link
            to={studioHref}
            onClick={onClose}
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
