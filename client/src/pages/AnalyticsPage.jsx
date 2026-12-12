import { ANALYTICS_OVERVIEW } from '../mocks/analyticsMock';
import { Card } from '../components/ui/Card';

export function AnalyticsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-headline-lg">Analytics</h1>
        <p className="text-body-md text-on-surface-variant">Cross-platform reach, engagement, and top-performing posts.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card><p className="text-label-md text-on-surface-variant">Impressions</p><p className="mt-1 font-display text-headline-md">{ANALYTICS_OVERVIEW.impressions}</p></Card>
        <Card><p className="text-label-md text-on-surface-variant">Engagement Rate</p><p className="mt-1 font-display text-headline-md">{ANALYTICS_OVERVIEW.engagementRate}</p></Card>
        <Card><p className="text-label-md text-on-surface-variant">Link Clicks</p><p className="mt-1 font-display text-headline-md">{ANALYTICS_OVERVIEW.clicks}</p></Card>
        <Card><p className="text-label-md text-on-surface-variant">Conversions</p><p className="mt-1 font-display text-headline-md">{ANALYTICS_OVERVIEW.conversions}</p></Card>
      </div>
      <Card className="space-y-3">
        <h2 className="font-display text-headline-sm">Top Posts</h2>
        {ANALYTICS_OVERVIEW.topPosts.map((p) => (
          <div key={p.id} className="flex items-center justify-between border-t border-outline-variant pt-3 text-body-sm">
            <span>{p.title} ({p.platform})</span>
            <span className="font-mono text-primary">{p.impressions} · {p.engagement}</span>
          </div>
        ))}
      </Card>
    </div>
  );
}
