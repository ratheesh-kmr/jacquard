import { useMemo } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ErrorState, LoadingState } from '../components/ui/States';
import { useToast } from '../components/ui/Toast';

const SAMPLE_BLOG_ANALYTICS = [
  {
    contentId: 'sample-blog-1',
    title: 'How Editorial Teams Ship 3x Faster Without Losing Brand Voice',
    type: 'article',
    platform: 'devto',
    publishedAt: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(),
    reach: 4820,
    impressions: 6410,
    likes: 184,
    comments: 26,
    shares: 41,
    engagementRate: 5.21,
    isSample: true,
  },
  {
    contentId: 'sample-blog-2',
    title: '2026 Sustainability & AI Content Operations Report',
    type: 'article',
    platform: 'linkedin',
    publishedAt: new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString(),
    reach: 3290,
    impressions: 4950,
    likes: 142,
    comments: 19,
    shares: 28,
    engagementRate: 5.74,
    isSample: true,
  },
  {
    contentId: 'sample-blog-3',
    title: 'Designing Zero-Leak Approval Guardrails for Social',
    type: 'article',
    platform: 'x',
    publishedAt: new Date(Date.now() - 8 * 24 * 3600 * 1000).toISOString(),
    reach: 2140,
    impressions: 3480,
    likes: 96,
    comments: 14,
    shares: 23,
    engagementRate: 6.21,
    isSample: true,
  },
];

function normalizeBlogItem(item) {
  const reach = typeof item.reach === 'number' ? item.reach : typeof item.impressions === 'number' ? item.impressions : 0;
  const impressions = typeof item.impressions === 'number' ? item.impressions : reach;
  const likes = typeof item.likes === 'number' ? item.likes : 0;
  const comments = typeof item.comments === 'number' ? item.comments : 0;
  const shares = typeof item.shares === 'number' ? item.shares : 0;
  const engagementRate =
    typeof item.engagementRate === 'number'
      ? item.engagementRate
      : reach > 0
      ? Number((((likes + comments + shares) / reach) * 100).toFixed(2))
      : 0;

  return {
    ...item,
    reach,
    impressions,
    likes,
    comments,
    shares,
    engagementRate,
    isSample: Boolean(item.isSample),
  };
}

function summarizeItems(items) {
  if (!items.length) {
    return {
      reach: 0,
      impressions: 0,
      likes: 0,
      comments: 0,
      shares: 0,
      engagementRate: 0,
    };
  }
  const reach = items.reduce((acc, item) => acc + (item.reach || 0), 0);
  const impressions = items.reduce((acc, item) => acc + (item.impressions || 0), 0);
  const likes = items.reduce((acc, item) => acc + (item.likes || 0), 0);
  const comments = items.reduce((acc, item) => acc + (item.comments || 0), 0);
  const shares = items.reduce((acc, item) => acc + (item.shares || 0), 0);
  const engagementRate = reach > 0 ? Number((((likes + comments + shares) / reach) * 100).toFixed(2)) : 0;
  return { reach, impressions, likes, comments, shares, engagementRate };
}

function fmtVal(val, suffix = '') {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return `0${suffix}`;
  return `${Number(val).toLocaleString()}${suffix}`;
}

function fmtTrend(val, hasLiveData) {
  if (!hasLiveData) return 'Sample baseline';
  if (val === null || val === undefined) return 'Live + baseline';
  const sign = val > 0 ? '+' : '';
  return `${sign}${val}% vs prior`;
}

function fmtDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function AnalyticsPage() {
  const { pushToast } = useToast();
  const { user } = useAuth();
  const isCreator = user?.role === 'creator';

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['analytics-overview'],
    queryFn: () => api.get('/api/analytics/overview?platform=all&range=30d'),
    refetchInterval: 30_000,
  });

  const syncMetricsMutation = useMutation({
    mutationFn: () => api.post('/api/analytics/sync', {}),
    onSuccess: (res) => {
      pushToast(`Synced metrics for ${res?.synced ?? 0} published target(s)`, 'success');
      refetch();
    },
    onError: (err) => pushToast(err.message || 'Failed to sync metrics', 'error'),
  });

  const sendReportMutation = useMutation({
    mutationFn: () => api.post('/api/reports/weekly/send-now', {}),
    onSuccess: (res) => {
      const msg =
        res.mode === 'brevo'
          ? `Weekly report sent to ${res.log?.recipient}`
          : `Saved local report preview (${res.weekKey})`;
      pushToast(msg, 'success');
    },
    onError: (err) => pushToast(err.message || 'Failed to send report', 'error'),
  });

  const viewModel = useMemo(() => {
    if (!data) return null;

    const rawLive = data.hasData ? data.blogAnalytics || data.bestContent || [] : [];
    const liveBlogs = rawLive.map((item) => normalizeBlogItem({ ...item, isSample: false }));
    const combinedBlogs = [...liveBlogs, ...SAMPLE_BLOG_ANALYTICS];

    const byPlatform = new Map();
    for (const item of combinedBlogs) {
      if (!byPlatform.has(item.platform)) byPlatform.set(item.platform, []);
      byPlatform.get(item.platform).push(item);
    }

    const platformComparison = [...byPlatform.entries()].map(([plat, items]) => ({
      platform: plat,
      posts: items.length,
      ...summarizeItems(items),
    }));

    const bestContent = [...combinedBlogs].sort(
      (a, b) =>
        (b.likes || 0) + (b.comments || 0) * 2 + (b.shares || 0) * 3 -
        ((a.likes || 0) + (a.comments || 0) * 2 + (a.shares || 0) * 3)
    );

    return {
      hasLiveData: liveBlogs.length > 0,
      liveCount: liveBlogs.length,
      totals: summarizeItems(combinedBlogs),
      trends: data.trends || {},
      platformComparison,
      bestContent,
      blogAnalytics: combinedBlogs,
    };
  }, [data]);

  if (isLoading) return <LoadingState label="Loading analytics..." />;
  if (isError) return <ErrorState message="Failed to load analytics" onRetry={refetch} />;

  const totals = viewModel?.totals || summarizeItems([]);
  const trends = viewModel?.trends || {};
  const hasLiveData = Boolean(viewModel?.hasLiveData);
  const blogAnalytics = viewModel?.blogAnalytics || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold text-[#171717]">Analytics</h1>
            {hasLiveData ? (
              <span className="inline-flex items-center rounded-full border border-[#087F5B]/25 bg-[#087F5B]/10 px-2.5 py-0.5 text-xs font-medium text-[#087F5B]">
                Live ({viewModel.liveCount}) + 3 Sample Blogs
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full border border-[#E2E1EC] bg-[#F8F7FC] px-2.5 py-0.5 text-xs font-medium text-[#5C5C66]">
                3 Sample Blogs (Demo)
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-[#5C5C66]">
            {isCreator
              ? 'Limited creator view — showing performance for your own published blogs and posts.'
              : hasLiveData
              ? 'Showing live published platform metrics alongside 3 sample baseline blogs.'
              : 'Showing 3 sample blog analytics. Publish to any connected platform to see live metrics alongside this baseline.'}
          </p>
        </div>
        {!isCreator && (
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="secondary"
              onClick={() => syncMetricsMutation.mutate()}
              disabled={syncMetricsMutation.isPending}
            >
              <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${syncMetricsMutation.isPending ? 'animate-spin' : ''}`} />
              {syncMetricsMutation.isPending ? 'Syncing...' : 'Sync metrics'}
            </Button>
            <Button
              variant="secondary"
              onClick={() => sendReportMutation.mutate()}
              disabled={sendReportMutation.isPending}
            >
              {sendReportMutation.isPending ? 'Sending...' : 'Send weekly report now'}
            </Button>
          </div>
        )}
      </div>

      <div className={`grid grid-cols-1 gap-4 ${isCreator ? 'sm:grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
        {(isCreator
          ? [
              { label: 'Reach', value: fmtVal(totals.reach), trend: fmtTrend(trends.reach, hasLiveData) },
              { label: 'Likes', value: fmtVal(totals.likes), trend: fmtTrend(trends.likes, hasLiveData) },
              {
                label: 'Engagement Rate',
                value: fmtVal(totals.engagementRate, '%'),
                trend: fmtTrend(trends.engagementRate, hasLiveData),
              },
            ]
          : [
              { label: 'Reach', value: fmtVal(totals.reach), trend: fmtTrend(trends.reach, hasLiveData) },
              { label: 'Impressions', value: fmtVal(totals.impressions), trend: fmtTrend(trends.impressions, hasLiveData) },
              {
                label: 'Engagement Rate',
                value: fmtVal(totals.engagementRate, '%'),
                trend: fmtTrend(trends.engagementRate, hasLiveData),
              },
              { label: 'Likes', value: fmtVal(totals.likes), trend: fmtTrend(trends.likes, hasLiveData) },
              { label: 'Comments', value: fmtVal(totals.comments), trend: fmtTrend(trends.comments, hasLiveData) },
              { label: 'Shares', value: fmtVal(totals.shares), trend: fmtTrend(trends.shares, hasLiveData) },
            ]
        ).map((kpi) => (
          <Card key={kpi.label} className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-[#777782]">{kpi.label}</p>
            <p className="mt-2 font-mono text-2xl font-bold text-[#171717]">{kpi.value}</p>
            <p className="mt-1 text-xs text-[#5C5C66]">{kpi.trend}</p>
          </Card>
        ))}
      </div>

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#171717]">Blog & Post Analytics</h2>
            <p className="text-xs text-[#5C5C66]">
              Per-blog and per-post metrics combining live platform syncs with sample baseline entries.
            </p>
          </div>
          <span className="font-mono text-xs text-[#777782]">
            {blogAnalytics.length} {blogAnalytics.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E1EC] text-xs uppercase tracking-wider text-[#777782]">
                <th className="pb-2.5 pr-4 font-medium">Blog / Post</th>
                <th className="pb-2.5 px-3 font-medium">Platform</th>
                <th className="pb-2.5 px-3 font-medium">Published</th>
                <th className="pb-2.5 px-3 text-right font-medium">Reach</th>
                <th className="pb-2.5 px-3 text-right font-medium">Impressions</th>
                <th className="pb-2.5 px-3 text-right font-medium">Likes</th>
                <th className="pb-2.5 px-3 text-right font-medium">Comments</th>
                <th className="pb-2.5 px-3 text-right font-medium">Shares</th>
                <th className="pb-2.5 pl-3 text-right font-medium">ER</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E1EC]">
              {blogAnalytics.map((item) => (
                <tr key={`${item.contentId}-${item.platform}`} className="hover:bg-[#F8F7FC]/70">
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-[#171717]">{item.title}</span>
                      {item.isSample ? (
                        <span className="shrink-0 rounded bg-[#F8F7FC] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[#777782] border border-[#E2E1EC]">
                          Sample
                        </span>
                      ) : (
                        <span className="shrink-0 rounded bg-[#087F5B]/10 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[#087F5B] border border-[#087F5B]/25">
                          Live
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-3 capitalize text-[#5C5C66]">{item.platform}</td>
                  <td className="py-3 px-3 text-xs text-[#5C5C66]">{fmtDate(item.publishedAt)}</td>
                  <td className="py-3 px-3 text-right font-mono text-[#171717]">{fmtVal(item.reach)}</td>
                  <td className="py-3 px-3 text-right font-mono text-[#171717]">{fmtVal(item.impressions)}</td>
                  <td className="py-3 px-3 text-right font-mono text-[#171717]">{fmtVal(item.likes)}</td>
                  <td className="py-3 px-3 text-right font-mono text-[#171717]">{fmtVal(item.comments)}</td>
                  <td className="py-3 px-3 text-right font-mono text-[#171717]">{fmtVal(item.shares)}</td>
                  <td className="py-3 pl-3 text-right font-mono font-medium text-[#087F5B]">
                    {fmtVal(item.engagementRate, '%')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {!isCreator && (
        <>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card className="p-5">
              <h2 className="font-display text-lg font-semibold text-[#171717]">Platform Comparison</h2>
              <div className="mt-4 space-y-3">
                {viewModel.platformComparison.map((p) => (
                  <div key={p.platform} className="flex items-center justify-between border-b border-[#E2E1EC] pb-2 text-sm">
                    <span className="font-medium capitalize text-[#171717]">
                      {p.platform} ({p.posts} {p.posts === 1 ? 'post' : 'posts'})
                    </span>
                    <span className="font-mono text-[#5C5C66]">
                      Reach: {fmtVal(p.reach)} · ER: {fmtVal(p.engagementRate, '%')}
                    </span>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="font-display text-lg font-semibold text-[#171717]">Best Content</h2>
              <div className="mt-4 space-y-3">
                {viewModel.bestContent.map((item) => (
                  <div key={`${item.contentId}-${item.platform}`} className="flex items-center justify-between border-b border-[#E2E1EC] pb-2 text-sm">
                    <span className="truncate font-medium text-[#171717]">{item.title}</span>
                    <span className="ml-2 shrink-0 font-mono text-xs text-[#087F5B]">
                      {item.platform} · {fmtVal(item.likes)} likes
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <Card className="p-5">
            <h2 className="font-display text-lg font-semibold text-[#171717]">Workflow Counts</h2>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {Object.entries(data?.workflowCounts || {}).map(([status, count]) => (
                <div key={status} className="rounded-xl bg-[#F8F7FC] p-3 text-center border border-[#E2E1EC]">
                  <p className="text-xs capitalize text-[#5C5C66]">{status.replace('_', ' ')}</p>
                  <p className="mt-1 font-mono text-xl font-bold text-[#171717]">{count}</p>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
