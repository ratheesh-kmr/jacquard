import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, X, Loader2, CheckCircle2, AlertCircle, ExternalLink } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ui/Toast';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { LoadingState, EmptyState } from '../components/ui/States';
import { getWorkspaceHome } from '../../../shared/permissions';

function formatPreviewBody(item) {
  const raw = String(item?.body || '');
  if (item?.type !== 'article') return raw;
  return raw
    .replace(/<\/(h[1-6]|p|li|div|blockquote)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function StepRow({ label, step }) {
  if (!step) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5">
      <div className="flex items-center gap-2.5 min-w-0">
        {step.status === 'running' ? (
          <Loader2 className="h-4 w-4 animate-spin text-primary shrink-0" />
        ) : step.status === 'success' ? (
          <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
        ) : step.status === 'error' ? (
          <AlertCircle className="h-4 w-4 text-error shrink-0" />
        ) : (
          <span className="h-2.5 w-2.5 rounded-full bg-outline-variant shrink-0" />
        )}
        <div className="min-w-0">
          <p className="text-sm font-medium text-on-surface">{label}</p>
          {step.detail && (
            <p className={`text-xs ${step.status === 'error' ? 'text-error' : 'text-on-surface-variant'}`}>
              {step.detail}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {step.url && (
          <a
            href={step.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-full border border-outline-variant bg-white px-2.5 py-1 text-xs font-medium text-primary hover:bg-emerald-soft"
          >
            View <ExternalLink className="h-3 w-3" />
          </a>
        )}
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
            step.status === 'running'
              ? 'bg-indigo-50 text-tertiary'
              : step.status === 'success'
              ? 'bg-success-container text-success'
              : step.status === 'error'
              ? 'bg-error-container text-error'
              : 'bg-surface-container text-on-surface-variant'
          }`}
        >
          {step.badge || step.status}
        </span>
      </div>
    </div>
  );
}

export function ApprovalsPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [items, setItems] = useState([]);
  const [recentApproved, setRecentApproved] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [comment, setComment] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const [publishingId, setPublishingId] = useState(null);
  const [progress, setProgress] = useState(null);
  const canAct = user?.role === 'admin' || user?.role === 'manager';
  const workspaceHome = getWorkspaceHome(user?.role);

  async function load() {
    setLoading(true);
    try {
      const [queueRes, recentRes] = await Promise.all([
        api.get('/api/content?status=in_review'),
        api.get('/api/content/recently-approved').catch(() => ({ items: [] })),
      ]);
      setItems(queueRes.items || []);
      setRecentApproved(recentRes.items || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function publishToPlatform(contentId, platform) {
    const key = platform;
    setProgress((prev) =>
      prev
        ? {
            ...prev,
            steps: {
              ...prev.steps,
              [key]: { status: 'running', badge: 'Posting...', detail: 'Sending to platform API...' },
            },
          }
        : prev
    );

    try {
      const res = await api.post(`/api/content/${contentId}/publish-platform`, { platform });
      const ok = res.outcome === 'published';
      setProgress((prev) =>
        prev
          ? {
              ...prev,
              steps: {
                ...prev.steps,
                [key]: {
                  status: ok ? 'success' : 'error',
                  badge: ok
                    ? res.simulated
                      ? 'Simulated'
                      : res.draft
                      ? 'DEV.to Draft'
                      : 'Published'
                    : res.outcome || 'Failed',
                  detail: ok
                    ? res.label ||
                      (res.draft
                        ? `Created draft on DEV.to (ID: ${res.externalId}) — set DEVTO_DRAFT_MODE=false to publish live`
                        : res.externalId
                        ? `External ID: ${res.externalId}`
                        : 'Published successfully')
                    : res.error || 'Publishing failed',
                  url: res.url || null,
                },
              },
            }
          : prev
      );
      return ok;
    } catch (err) {
      setProgress((prev) =>
        prev
          ? {
              ...prev,
              steps: {
                ...prev.steps,
                [key]: {
                  status: 'error',
                  badge: 'Failed',
                  detail: err.message || 'Request failed',
                },
              },
            }
          : prev
      );
      return false;
    }
  }

  async function handleApprove(item) {
    const id = item._id;
    setPublishingId(id);
    setProgress({
      title: item.title || 'Untitled',
      finished: false,
      steps: {
        approve: { status: 'running', badge: 'Approving...', detail: 'Validating permissions & approving content' },
        linkedin: { status: 'pending', badge: 'Waiting', detail: 'Queued for LinkedIn' },
        devto: { status: 'pending', badge: 'Waiting', detail: 'Queued for DEV.to' },
      },
    });

    try {
      await api.post(`/api/content/${id}/approve`, {});
      setProgress((prev) =>
        prev
          ? {
              ...prev,
              steps: {
                ...prev.steps,
                approve: { status: 'success', badge: 'Approved', detail: 'Content approved for publishing' },
              },
            }
          : prev
      );
    } catch (err) {
      setProgress((prev) =>
        prev
          ? {
              ...prev,
              finished: true,
              steps: {
                ...prev.steps,
                approve: { status: 'error', badge: 'Blocked', detail: err.message || 'Failed to approve' },
                linkedin: { status: 'error', badge: 'Cancelled', detail: 'Approval required before posting' },
                devto: { status: 'error', badge: 'Cancelled', detail: 'Approval required before posting' },
              },
            }
          : prev
      );
      addToast(err.message || 'Failed to approve', 'error');
      setPublishingId(null);
      return;
    }

    const [liOk, devtoOk] = await Promise.all([
      publishToPlatform(id, 'linkedin'),
      publishToPlatform(id, 'devto'),
    ]);

    setProgress((prev) => (prev ? { ...prev, finished: true } : prev));
    setPublishingId(null);
    await load();

    if (liOk && devtoOk) {
      addToast('Approved & posted to LinkedIn and DEV.to', 'success');
    } else if (liOk || devtoOk) {
      addToast('Approved — published to 1 platform (see progress for details)', 'success');
    } else {
      addToast('Approved, but publishing had platform errors (see progress)', 'error');
    }
  }

  function openRejectModal(item) {
    setRejectTarget(item);
    setComment('');
  }

  async function handleReject(e) {
    e?.preventDefault();
    if (!rejectTarget) return;
    const trimmed = comment.trim();
    if (trimmed.length < 5) {
      addToast('Please provide clear feedback (at least 5 characters)', 'error');
      return;
    }
    setRejecting(true);
    try {
      await api.post(`/api/content/${rejectTarget._id}/reject`, { comment: trimmed });
      addToast(`Rejected and notified ${rejectTarget.createdBy?.name || 'the creator'} with feedback`, 'success');
      setRejectTarget(null);
      setComment('');
      load();
    } catch (err) {
      addToast(err.message || 'Failed to reject', 'error');
    } finally {
      setRejecting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Review Queue</h1>
        <p className="text-sm text-on-surface-variant">
          {canAct
            ? 'Approve to automatically publish to LinkedIn and DEV.to with live progress, or request changes.'
            : 'Track your content awaiting review.'}
        </p>
      </div>

      {progress && (
        <Card className="space-y-3 border-primary/30 bg-surface-container-lowest">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-medium text-on-surface">Approval & Publishing Progress</h2>
              <p className="text-xs text-on-surface-variant truncate">{progress.title}</p>
            </div>
            {progress.finished && (
              <Button size="sm" variant="secondary" onClick={() => setProgress(null)}>
                Dismiss
              </Button>
            )}
          </div>
          <div className="space-y-2">
            <StepRow label="1. Content Approval" step={progress.steps.approve} />
            <StepRow label="2. LinkedIn Publish" step={progress.steps.linkedin} />
            <StepRow label="3. DEV.to Publish" step={progress.steps.devto} />
          </div>
        </Card>
      )}

      {loading ? (
        <LoadingState label="Loading review queue..." />
      ) : items.length === 0 ? (
        <EmptyState title="Queue is empty" description="No content is currently awaiting review." />
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const isBusy = publishingId === item._id;
            return (
              <Card key={item._id} className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={item.type === 'article' ? `${workspaceHome}/blog` : `${workspaceHome}/studio/${item._id}`}
                        className="font-medium text-on-surface hover:text-primary"
                      >
                        {item.title || 'Untitled'}
                      </Link>
                      <StatusBadge status={item.status} />
                      {item.type === 'article' && (
                        <span className="rounded-full bg-emerald-soft px-2.5 py-0.5 text-xs font-medium text-primary">
                          Blog Article
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-on-surface-variant">
                      By {item.createdBy?.name || 'Unknown'} · v{item.version}
                    </p>
                  </div>

                  {canAct && (
                    <div className="flex items-center gap-2">
                      <Button size="sm" onClick={() => handleApprove(item)} disabled={Boolean(publishingId)}>
                        {isBusy ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Check className="h-4 w-4" />
                        )}
                        {isBusy ? 'Approving & Posting...' : 'Approve & Publish'}
                      </Button>
                      <Button variant="secondary" size="sm" onClick={() => openRejectModal(item)} disabled={Boolean(publishingId)}>
                        <X className="h-4 w-4" /> Reject
                      </Button>
                    </div>
                  )}
                </div>

                <p className="rounded-xl bg-surface-container-low p-3 text-sm text-on-surface whitespace-pre-wrap line-clamp-6">
                  {formatPreviewBody(item)}
                </p>
              </Card>
            );
          })}
        </div>
      )}

      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-on-surface">Recently Approved</h2>
          <span className="text-xs text-on-surface-variant">{recentApproved.length} recent</span>
        </div>
        {recentApproved.length === 0 ? (
          <Card className="p-4 text-sm text-on-surface-variant">No approved content yet.</Card>
        ) : (
          <div className="space-y-3">
            {recentApproved.map((item) => (
              <Card key={item._id} className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={item.type === 'article' ? `${workspaceHome}/blog` : `${workspaceHome}/studio/${item._id}`}
                      className="font-medium text-on-surface hover:text-primary truncate"
                    >
                      {item.title || 'Untitled'}
                    </Link>
                    <StatusBadge status={item.status} />
                    <span className="rounded-full bg-emerald-soft px-2.5 py-0.5 text-xs font-medium text-primary">
                      {item.type === 'article' ? 'Blog Article' : 'Social Post'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-on-surface-variant">
                    Approved by{' '}
                    <strong className="font-medium text-on-surface">
                      {item.approvedBy?.name || 'Reviewer'}
                    </strong>
                    {item.approvedBy?.role ? ` (${item.approvedBy.role})` : ''} ·{' '}
                    {item.approvedAt ? new Date(item.approvedAt).toLocaleString() : ''}
                    {item.createdBy?.name ? ` · Author: ${item.createdBy.name}` : ''}
                  </p>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => {
          if (!rejecting) {
            setRejectTarget(null);
            setComment('');
          }
        }}
        title="Reject & Send Feedback"
      >
        <form onSubmit={handleReject} className="space-y-4">
          <div className="rounded-xl bg-surface-container-low p-3 text-xs text-on-surface-variant">
            <p className="font-medium text-on-surface">{rejectTarget?.title || 'Untitled'}</p>
            <p className="mt-0.5">
              Creator: {rejectTarget?.createdBy?.name || 'Unknown'} · This feedback will be sent directly to the creator&apos;s notifications.
            </p>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-on-surface-variant">Quick feedback suggestions</p>
            <div className="flex flex-wrap gap-1.5">
              {[
                'Align tone with brand voice',
                'Clarify the call-to-action',
                'Fix typos or formatting',
                'Add supporting details or stats',
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setComment((prev) => (prev.trim() ? `${prev.trim()}. ${preset}` : preset))}
                  className="rounded-full border border-outline-variant bg-surface-container-lowest px-2.5 py-1 text-xs text-on-surface hover:bg-surface-container"
                >
                  + {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reject-feedback" className="block text-xs font-medium text-on-surface">
              Feedback for creator <span className="text-error">*</span>
            </label>
            <textarea
              id="reject-feedback"
              rows={4}
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Explain what needs to be updated before this can be approved..."
              className="w-full rounded-xl border border-outline-variant bg-white p-3 text-sm text-on-surface outline-none focus:border-primary"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={rejecting}
              onClick={() => {
                setRejectTarget(null);
                setComment('');
              }}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={rejecting || comment.trim().length < 5}>
              {rejecting ? 'Sending Feedback...' : 'Send Feedback & Reject'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
