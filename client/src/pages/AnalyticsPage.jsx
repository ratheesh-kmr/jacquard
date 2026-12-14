import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Select';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States';
import { useToast } from '../components/ui/Toast';

function fmtVal(val, suffix = '') {
  if (val === null || val === undefined) return 'Unavailable';
  return `${Number(val).toLocaleString()}${suffix}`;
}

function fmtTrend(val) {
  if (val === null || val === undefined) return 'No prior data';
  const sign = val > 0 ? '+' : '';
  return `${sign}${val}% vs prior`;
}

export function AnalyticsPage() {
  const { pushToast } = useToast();
  const [platform, setPlatform] = useState('all');
  const [range, setRange] = useState('30d');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['analytics-overview', platform, range],
    queryFn: () => api.get(`/api/analytics/overview?platform=${platform}&range=${range}`),
    refetchInterval: 30_000,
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

  if (isLoading) return <LoadingState label="Loading analytics..." />;
  if (isError) return <ErrorState message="Failed to load analytics" onRetry={refetch} />;

  const totals = data?.totals || {};
  const trends = data?.trends || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#171717]">Analytics</h1>
          <p className="text-sm text-[#5C5C66]">
            Real published post performance (simulated and draft posts excluded).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Select value={platform} onChange={(e) => setPlatform(e.target.value)} aria-label="Platform filter">
            <option value="all">All platforms</option>
            <option value="x">X</option>
            <option value="linkedin">LinkedIn</option>
            <option value="instagram">Instagram</option>
            <option value="facebook">Facebook</option>
            <option value="devto">DEV.to</option>
          </Select>
          <Select value={range} onChange={(e) => setRange(e.target.value)} aria-label="Date range">
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
          </Select>
          <Button
            variant="secondary"
            onClick={() => sendReportMutation.mutate()}
            disabled={sendReportMutation.isPending}
          >
            {sendReportMutation.isPending ? 'Sending...' : 'Send weekly report now'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { label: 'Reach', value: fmtVal(totals.reach), trend: fmtTrend(trends.reach) },
          { label: 'Impressions', value: fmtVal(totals.impressions), trend: fmtTrend(trends.impressions) },
          { label: 'Engagement Rate', value: fmtVal(totals.engagementRate, '%'), trend: fmtTrend(trends.engagementRate) },
          { label: 'Likes', value: fmtVal(totals.likes), trend: fmtTrend(trends.likes) },
          { label: 'Comments', value: fmtVal(totals.comments), trend: fmtTrend(trends.comments) },
          { label: 'Shares', value: fmtVal(totals.shares), trend: fmtTrend(trends.shares) },
        ].map((kpi) => (
          <Card key={kpi.label} className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-[#777782]">{kpi.label}</p>
            <p className="mt-2 font-mono text-2xl font-bold text-[#171717]">{kpi.value}</p>
            <p className="mt-1 text-xs text-[#5C5C66]">{kpi.trend}</p>
          </Card>
        ))}
      </div>

      {!data?.hasData ? (
        <EmptyState
          title="No real metrics yet"
          description="Publish posts to connected platforms and sync metrics to see charts and comparisons."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="p-5">
            <h2 className="font-display text-lg font-semibold text-[#171717]">Platform Comparison</h2>
            <div className="mt-4 space-y-3">
              {data.platformComparison.map((p) => (
                <div key={p.platform} className="flex items-center justify-between border-b border-[#E2E1EC] pb-2 text-sm">
                  <span className="font-medium capitalize text-[#171717]">{p.platform} ({p.posts} posts)</span>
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
              {data.bestContent.map((item) => (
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
      )}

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
    </div>
  );
}
