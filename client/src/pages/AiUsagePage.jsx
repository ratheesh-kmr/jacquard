import { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';
import { Card } from '../components/ui/Card';
import { StatusBadge } from '../components/ui/StatusBadge';
import { LoadingState } from '../components/ui/States';

const SAMPLE_AI_LOGS = [
  {
    _id: 'sample-ai-1',
    feature: 'blog_article',
    userId: { email: 'creator@jacquard.ai' },
    model: 'gemini-2.5-flash',
    inputTokens: 1420,
    outputTokens: 2860,
    costUsd: 0.00194,
    status: 'success',
    createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    isSample: true,
  },
  {
    _id: 'sample-ai-2',
    feature: 'blog_outline',
    userId: { email: 'creator@jacquard.ai' },
    model: 'gemini-2.5-flash',
    inputTokens: 640,
    outputTokens: 980,
    costUsd: 0.00072,
    status: 'success',
    createdAt: new Date(Date.now() - 6 * 3600 * 1000).toISOString(),
    isSample: true,
  },
  {
    _id: 'sample-ai-3',
    feature: 'seo_check',
    userId: { email: 'manager@jacquard.ai' },
    model: 'gemini-2.5-flash',
    inputTokens: 1850,
    outputTokens: 520,
    costUsd: 0.00089,
    status: 'success',
    createdAt: new Date(Date.now() - 18 * 3600 * 1000).toISOString(),
    isSample: true,
  },
  {
    _id: 'sample-ai-4',
    feature: 'social_repackage',
    userId: { email: 'manager@jacquard.ai' },
    model: 'grok-3-mini',
    inputTokens: 1120,
    outputTokens: 740,
    costUsd: 0.00112,
    status: 'success',
    createdAt: new Date(Date.now() - 36 * 3600 * 1000).toISOString(),
    isSample: true,
  },
  {
    _id: 'sample-ai-5',
    feature: 'comment_reply_suggestion',
    userId: { email: 'admin@jacquard.ai' },
    model: 'gemini-2.5-flash',
    inputTokens: 390,
    outputTokens: 210,
    costUsd: 0.00024,
    status: 'success',
    createdAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
    isSample: true,
  },
];

export function AiUsagePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/api/ai/usage')
      .then(setData)
      .catch((err) => setError(err.message || 'Failed to load AI usage'))
      .finally(() => setLoading(false));
  }, []);

  const viewModel = useMemo(() => {
    const liveLogs = (data?.logs || []).map((log) => ({ ...log, isSample: false }));
    const combinedLogs = [...liveLogs, ...SAMPLE_AI_LOGS];

    const sampleTotals = SAMPLE_AI_LOGS.reduce(
      (acc, log) => ({
        totalCalls: acc.totalCalls + 1,
        totalInputTokens: acc.totalInputTokens + (log.inputTokens || 0),
        totalOutputTokens: acc.totalOutputTokens + (log.outputTokens || 0),
        totalCostUsd: acc.totalCostUsd + (log.costUsd || 0),
      }),
      { totalCalls: 0, totalInputTokens: 0, totalOutputTokens: 0, totalCostUsd: 0 }
    );

    const liveSummary = data?.summary || {};
    const summary = {
      totalCalls: (liveSummary.totalCalls || 0) + sampleTotals.totalCalls,
      totalInputTokens: (liveSummary.totalInputTokens || 0) + sampleTotals.totalInputTokens,
      totalOutputTokens: (liveSummary.totalOutputTokens || 0) + sampleTotals.totalOutputTokens,
      totalCostUsd: (liveSummary.totalCostUsd || 0) + sampleTotals.totalCostUsd,
    };

    return {
      hasLiveLogs: liveLogs.length > 0,
      logs: combinedLogs,
      summary,
    };
  }, [data]);

  if (loading) return <LoadingState label="Loading AI usage..." />;
  if (error) return <Card className="p-6 text-sm text-[#DC2626]">{error}</Card>;

  const s = viewModel.summary;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-headline-lg">AI Usage & Cost</h1>
          <p className="text-body-md text-on-surface-variant">
            Admin log of Gemini & fallback AI calls, tokens, and estimated cost (live calls + sample baseline).
          </p>
        </div>
        <div className="flex items-center gap-2">
          {viewModel.hasLiveLogs ? (
            <span className="text-xs px-3 py-1 rounded-full bg-[#087F5B]/10 text-[#087F5B] font-medium">
              Live + Sample Data
            </span>
          ) : (
            <span className="text-xs px-3 py-1 rounded-full bg-[#F8F7FC] text-[#5C5C66] border border-[#E2E1EC] font-medium">
              Sample Baseline
            </span>
          )}
          {data?.mockMode && (
            <span className="text-xs px-3 py-1 rounded-full bg-[#FEF3C7] text-[#D97706] font-medium">Mock Mode Active</span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="text-xs text-[#5C5C66]">Total Calls</div>
          <div className="mt-1 font-mono text-2xl font-bold">{s.totalCalls.toLocaleString()}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[#5C5C66]">Input Tokens</div>
          <div className="mt-1 font-mono text-2xl font-bold">{s.totalInputTokens.toLocaleString()}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[#5C5C66]">Output Tokens</div>
          <div className="mt-1 font-mono text-2xl font-bold">{s.totalOutputTokens.toLocaleString()}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[#5C5C66]">Est. Cost (USD)</div>
          <div className="mt-1 font-mono text-2xl font-bold">${Number(s.totalCostUsd || 0).toFixed(4)}</div>
        </Card>
      </div>

      <Card className="p-4 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="border-b border-[#E2E1EC] text-xs text-[#5C5C66]">
              <th className="py-2 pr-4">Feature</th>
              <th className="py-2 pr-4">User</th>
              <th className="py-2 pr-4">Model</th>
              <th className="py-2 pr-4">Tokens</th>
              <th className="py-2 pr-4">Cost</th>
              <th className="py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {viewModel.logs.map((log) => (
              <tr key={log._id} className="border-b border-[#E2E1EC]/60">
                <td className="py-2 pr-4 font-medium">
                  <div className="flex items-center gap-2">
                    <span>{log.feature}</span>
                    {log.isSample ? (
                      <span className="rounded bg-[#F8F7FC] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[#777782] border border-[#E2E1EC]">
                        Sample
                      </span>
                    ) : (
                      <span className="rounded bg-[#087F5B]/10 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[#087F5B] border border-[#087F5B]/25">
                        Live
                      </span>
                    )}
                  </div>
                </td>
                <td className="py-2 pr-4 text-xs text-[#5C5C66]">{log.userId?.email || 'system'}</td>
                <td className="py-2 pr-4 font-mono text-xs">{log.model}</td>
                <td className="py-2 pr-4 font-mono text-xs">{log.inputTokens}/{log.outputTokens}</td>
                <td className="py-2 pr-4 font-mono text-xs">${Number(log.costUsd || 0).toFixed(5)}</td>
                <td className="py-2"><StatusBadge status={log.status === 'error' ? 'failed' : 'published'} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
