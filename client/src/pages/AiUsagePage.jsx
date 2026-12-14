import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { Card } from '../components/ui/Card';
import { StatusBadge } from '../components/ui/StatusBadge';
import { LoadingState } from '../components/ui/States';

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

  if (loading) return <LoadingState label="Loading AI usage..." />;
  if (error) return <Card className="p-6 text-sm text-[#DC2626]">{error}</Card>;

  const s = data?.summary || {};
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-headline-lg">AI Usage & Cost</h1>
          <p className="text-body-md text-on-surface-variant">Admin log of Gemini & mock AI calls, tokens, and estimated cost.</p>
        </div>
        {data?.mockMode && (
          <span className="text-xs px-3 py-1 rounded-full bg-[#FEF3C7] text-[#D97706] font-medium">Mock Mode Active</span>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4"><div className="text-xs text-[#5C5C66]">Total Calls</div><div className="text-2xl font-bold">{s.totalCalls || 0}</div></Card>
        <Card className="p-4"><div className="text-xs text-[#5C5C66]">Input Tokens</div><div className="text-2xl font-bold">{s.totalInputTokens || 0}</div></Card>
        <Card className="p-4"><div className="text-xs text-[#5C5C66]">Output Tokens</div><div className="text-2xl font-bold">{s.totalOutputTokens || 0}</div></Card>
        <Card className="p-4"><div className="text-xs text-[#5C5C66]">Est. Cost (USD)</div><div className="text-2xl font-bold">${Number(s.totalCostUsd || 0).toFixed(4)}</div></Card>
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
            {(data?.logs || []).map((log) => (
              <tr key={log._id} className="border-b border-[#E2E1EC]/60">
                <td className="py-2 pr-4 font-medium">{log.feature}</td>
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
