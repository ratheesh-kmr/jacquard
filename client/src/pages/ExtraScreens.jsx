import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../context/AuthContext';

export function AiUsagePage() {
  return (
    <div className="space-y-4">
      <h1 className="font-display text-headline-lg">AI Usage Log</h1>
      <Card className="text-body-md text-on-surface-variant">
        All AI generation calls and token costs appear in the AI Usage page.
      </Card>
    </div>
  );
}

export function CommentsPage() {
  const { user } = useAuth();
  const { pushToast } = useToast();
  const qc = useQueryClient();
  const [drafts, setDrafts] = useState({});
  const isManager = user?.role === 'admin' || user?.role === 'manager';

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['comments'],
    queryFn: () => api.get('/api/comments'),
  });

  const fetchMutation = useMutation({
    mutationFn: () => api.post('/api/comments/fetch', {}),
    onSuccess: (res) => {
      pushToast(`Fetched ${res.fetched} comments`, 'success');
      qc.invalidateQueries({ queryKey: ['comments'] });
    },
    onError: (err) => pushToast(err.message, 'error'),
  });

  const suggestMutation = useMutation({
    mutationFn: (id) => api.post(`/api/comments/${id}/suggest-reply`, {}),
    onSuccess: (res) => {
      setDrafts((d) => ({ ...d, [res.comment._id]: res.comment.suggestedReply }));
      qc.invalidateQueries({ queryKey: ['comments'] });
    },
    onError: (err) => pushToast(err.message, 'error'),
  });

  const approveMutation = useMutation({
    mutationFn: ({ id, reply }) => api.post(`/api/comments/${id}/approve`, { reply }),
    onSuccess: (res) => {
      pushToast(res.comment.status === 'sent' ? 'Reply sent' : 'Reply approved for copy', 'success');
      qc.invalidateQueries({ queryKey: ['comments'] });
    },
    onError: (err) => pushToast(err.message, 'error'),
  });

  if (isLoading) return <LoadingState label="Loading comments..." />;
  if (isError) return <ErrorState message="Failed to load comments" onRetry={refetch} />;

  const comments = data?.comments || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#171717]">Comment Replies</h1>
          <p className="text-sm text-[#5C5C66]">
            AI drafts replies; a manager must approve before any reply is sent.
          </p>
        </div>
        <Button onClick={() => fetchMutation.mutate()} disabled={fetchMutation.isPending}>
          {fetchMutation.isPending ? 'Fetching...' : 'Fetch comments'}
        </Button>
      </div>

      {comments.length === 0 ? (
        <EmptyState title="No comments yet" description="Fetch comments from published posts to review and reply." />
      ) : (
        <div className="space-y-4">
          {comments.map((c) => {
            const replyText = drafts[c._id] ?? c.suggestedReply ?? '';
            return (
              <Card key={c._id} className="p-5 space-y-3">
                <div className="flex items-center justify-between text-xs text-[#5C5C66]">
                  <span className="font-medium capitalize text-[#171717]">
                    {c.authorName} · {c.platform}
                  </span>
                  <span className="rounded-full bg-[#EFEEF6] px-2.5 py-0.5 capitalize">{c.status}</span>
                </div>
                <p className="text-sm text-[#171717]">{c.text}</p>
                <textarea
                  className="w-full rounded-xl border border-[#E2E1EC] bg-[#F8F7FC] p-3 text-sm text-[#171717]"
                  rows={2}
                  placeholder="Suggested reply..."
                  value={replyText}
                  onChange={(e) => setDrafts((d) => ({ ...d, [c._id]: e.target.value }))}
                />
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" onClick={() => suggestMutation.mutate(c._id)}>
                    Suggest AI reply
                  </Button>
                  {isManager && c.canReplyViaApi && (
                    <Button onClick={() => approveMutation.mutate({ id: c._id, reply: replyText })}>
                      Approve & Send
                    </Button>
                  )}
                  {!c.canReplyViaApi && (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        navigator.clipboard?.writeText(replyText);
                        pushToast('Reply copied to clipboard', 'success');
                      }}
                    >
                      Copy reply
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AbResultsPage() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['ab-tests'],
    queryFn: () => api.get('/api/ab-tests'),
  });

  if (isLoading) return <LoadingState label="Loading A/B results..." />;
  if (isError) return <ErrorState message="Failed to load A/B tests" onRetry={refetch} />;

  const tests = data?.tests || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#171717]">A/B Test Results</h1>
        <p className="text-sm text-[#5C5C66]">
          Side-by-side variant performance at comparable time slots.
        </p>
      </div>

      {tests.length === 0 ? (
        <EmptyState title="No A/B tests yet" description="Create an A/B test to compare two content variants." />
      ) : (
        <div className="space-y-4">
          {tests.map((t) => (
            <Card key={t._id} className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#171717]">{t.name}</h2>
                  <p className="text-xs text-[#5C5C66] capitalize">
                    Platform: {t.platform} · {t.comparableSlots ? 'Comparable time slots' : 'Non-comparable slots'}
                  </p>
                </div>
                <span className="rounded-full bg-[#EFEEF6] px-3 py-1 text-xs font-medium text-[#171717]">
                  {t.statusLabel}
                  {t.winner ? ` · Winner: Variant ${t.winner}` : ''}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {[
                  { label: 'Variant A', item: t.variantA },
                  { label: 'Variant B', item: t.variantB },
                ].map(({ label, item }) => (
                  <div key={label} className="rounded-xl border border-[#E2E1EC] bg-[#F8F7FC] p-4">
                    <p className="text-xs font-semibold uppercase text-[#777782]">{label}</p>
                    <p className="mt-1 font-medium text-[#171717]">{item?.content?.title || 'Untitled'}</p>
                    <div className="mt-3 grid grid-cols-3 gap-2 font-mono text-xs text-[#5C5C66]">
                      <div>Impr: {item?.metrics?.impressions ?? 'Unavailable'}</div>
                      <div>Reach: {item?.metrics?.reach ?? 'Unavailable'}</div>
                      <div>ER: {item?.metrics?.engagementRate !== null && item?.metrics?.engagementRate !== undefined ? `${item.metrics.engagementRate}%` : 'Unavailable'}</div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
