import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, X } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ui/Toast';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { StatusBadge } from '../components/ui/StatusBadge';
import { LoadingState, EmptyState } from '../components/ui/States';
import { TeamPage } from './TeamPage';

export function ApprovalsPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rejectId, setRejectId] = useState(null);
  const [comment, setComment] = useState('');
  const canAct = user?.role === 'admin' || user?.role === 'manager';

  async function load() {
    setLoading(true);
    try {
      const data = await api.get('/api/content?status=in_review');
      setItems(data.items || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleApprove(id) {
    try {
      await api.post(`/api/content/${id}/approve`, {});
      addToast('Content approved', 'success');
      load();
    } catch (err) {
      addToast(err.message || 'Failed to approve', 'error');
    }
  }

  async function handleReject(id) {
    if (!comment.trim()) {
      addToast('Please enter a rejection comment', 'error');
      return;
    }
    try {
      await api.post(`/api/content/${id}/reject`, { comment });
      addToast('Returned to draft with feedback', 'success');
      setRejectId(null);
      setComment('');
      load();
    } catch (err) {
      addToast(err.message || 'Failed to reject', 'error');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Review Queue</h1>
        <p className="text-sm text-on-surface-variant">
          {canAct ? 'Approve or request changes on submitted content.' : 'Track your content awaiting review.'}
        </p>
      </div>

      {loading ? (
        <LoadingState label="Loading review queue..." />
      ) : items.length === 0 ? (
        <EmptyState title="Queue is empty" description="No content is currently awaiting review." />
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <Card key={item._id} className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Link to={`/app/${user?.role || 'creator'}/studio/${item._id}`} className="font-medium text-on-surface hover:text-primary">
                      {item.title || 'Untitled'}
                    </Link>
                    <StatusBadge status={item.status} />
                  </div>
                  <p className="mt-1 text-xs text-on-surface-variant">
                    By {item.createdBy?.name || 'Unknown'} · v{item.version}
                  </p>
                </div>

                {canAct && (
                  <div className="flex items-center gap-2">
                    <Button size="sm" onClick={() => handleApprove(item._id)}>
                      <Check className="h-4 w-4" /> Approve
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => setRejectId(item._id)}>
                      <X className="h-4 w-4" /> Reject
                    </Button>
                  </div>
                )}
              </div>

              <p className="rounded-xl bg-surface-container-low p-3 text-sm text-on-surface whitespace-pre-wrap">
                {item.body}
              </p>

              {rejectId === item._id && (
                <div className="flex flex-wrap items-center gap-2 border-t border-outline-variant pt-3">
                  <input
                    type="text"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Reason for requesting changes (required)..."
                    className="flex-1 rounded-xl border border-outline-variant bg-white px-3 py-2 text-sm"
                  />
                  <Button size="sm" onClick={() => handleReject(item._id)}>
                    Confirm Reject
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setRejectId(null)}>
                    Cancel
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {user?.role === 'admin' && (
        <div className="pt-6 border-t border-outline-variant/40">
          <TeamPage />
        </div>
      )}
    </div>
  );
}
