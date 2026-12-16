import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { StatusBadge } from '../components/ui/StatusBadge';

const MOCK_WEEKLY_BARS = [
  { day: 'Mon', h: 'h-[42%]', cls: 'bg-surface-container-high', labelCls: 'text-on-surface-variant' },
  { day: 'Tue', h: 'h-[58%]', cls: 'bg-surface-container-high', labelCls: 'text-on-surface-variant' },
  { day: 'Wed', h: 'h-[72%]', cls: 'bg-emerald-soft border border-emerald-accent/40', labelCls: 'text-on-surface-variant' },
  { day: 'Thu', h: 'h-[61%]', cls: 'bg-surface-container-high', labelCls: 'text-on-surface-variant' },
  { day: 'Fri', h: 'h-[92%]', cls: 'bg-emerald-accent', labelCls: 'text-on-surface' },
  { day: 'Sat', h: 'h-[54%]', cls: 'bg-surface-container-high', labelCls: 'text-on-surface-variant' },
  { day: 'Sun', h: 'h-[76%]', cls: 'bg-emerald-soft border border-emerald-accent/40', labelCls: 'text-on-surface-variant' },
];

export function DashboardPage() {
  const { user } = useAuth();
  const isCreator = user?.role === 'creator';
  const base = `/app/${user?.role || 'admin'}`;

  const { data: counts } = useQuery({
    queryKey: ['dashboard-counts'],
    queryFn: () => api.get('/calendar/dashboard-counts'),
    enabled: !isCreator,
  });

  const { data: myContentData } = useQuery({
    queryKey: ['creator-overview-content'],
    queryFn: () => api.get('/api/content'),
    enabled: isCreator,
  });

  if (isCreator) {
    const myItems = myContentData?.items || myContentData?.contents || [];
    const creatorPublished = myItems.filter((i) => i.status === 'published').length;
    const creatorScheduled = myItems.filter((i) => i.status === 'scheduled').length;
    const creatorInReview = myItems.filter((i) => i.status === 'in_review').length;
    const creatorDrafts = myItems.filter((i) => i.status === 'draft').length;
    const recentItems = myItems.slice(0, 5);

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-semibold text-on-surface">
              Welcome back, {user?.name || 'Creator'}
            </h1>
            <p className="mt-1 text-sm text-on-surface-variant">
              Your creator overview — limited to your own drafts, submissions, and published content.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to={`${base}/studio`}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-on-primary shadow-sm hover:bg-on-primary-container transition-colors"
            >
              New Content
            </Link>
            <Link
              to={`${base}/blog`}
              className="inline-flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container-lowest px-5 py-2.5 text-sm font-medium text-on-surface hover:bg-surface-container transition-colors"
            >
              Blog Manager
            </Link>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-outline-variant/70 bg-surface-container-lowest p-5">
            <p className="text-xs font-medium text-on-surface-variant">Your Published</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-success tabular-nums">{creatorPublished}</p>
          </div>
          <div className="rounded-xl border border-outline-variant/70 bg-surface-container-lowest p-5">
            <p className="text-xs font-medium text-on-surface-variant">Your Scheduled</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-primary tabular-nums">{creatorScheduled}</p>
          </div>
          <div className="rounded-xl border border-outline-variant/70 bg-surface-container-lowest p-5">
            <p className="text-xs font-medium text-on-surface-variant">Awaiting Review</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-warning tabular-nums">{creatorInReview}</p>
          </div>
          <div className="rounded-xl border border-outline-variant/70 bg-surface-container-lowest p-5">
            <p className="text-xs font-medium text-on-surface-variant">Your Drafts</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-on-surface tabular-nums">{creatorDrafts}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 rounded-xl bg-surface-container-lowest border border-outline-variant/70 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-headline text-base font-medium text-on-surface">Your Recent Content</h2>
              <Link to={`${base}/studio`} className="text-xs font-medium text-primary hover:underline">
                Open Studio
              </Link>
            </div>
            {recentItems.length === 0 ? (
              <p className="py-6 text-center text-sm text-on-surface-variant">
                No content created yet. Start a post in AI Content Studio or a blog in Blog Manager.
              </p>
            ) : (
              <div className="divide-y divide-outline-variant/60">
                {recentItems.map((item) => (
                  <div key={item._id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0 flex-1">
                      <Link
                        to={item.type === 'article' ? `${base}/blog` : `${base}/studio/${item._id}`}
                        className="block truncate text-sm font-medium text-on-surface hover:text-primary"
                      >
                        {item.title || (item.body ? item.body.slice(0, 60) : 'Untitled')}
                      </Link>
                      <p className="text-xs text-on-surface-variant capitalize">
                        {item.type === 'article' ? 'Blog Article' : 'Social Post'} · Updated{' '}
                        {new Date(item.updatedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 rounded-xl bg-surface-container-lowest border border-outline-variant/70 p-6">
            <h2 className="font-headline text-base font-medium text-on-surface mb-4">Workspace session</h2>
            <div className="grid grid-cols-3 gap-3 text-sm">
              <div className="rounded-lg bg-surface-container-low p-3">
                <p className="text-xs text-on-surface-variant">Role</p>
                <p className="mt-1 font-medium capitalize text-primary">{user?.role || 'creator'}</p>
              </div>
              <div className="rounded-lg bg-surface-container-low p-3">
                <p className="text-xs text-on-surface-variant">Time Zone</p>
                <p className="mt-1 font-mono text-xs text-on-surface truncate">{user?.timezone || 'UTC'}</p>
              </div>
              <div className="rounded-lg bg-surface-container-low p-3">
                <p className="text-xs text-on-surface-variant">Status</p>
                <div className="mt-1">
                  <StatusBadge status={user?.active ? 'active' : 'inactive'} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const publishedCount = counts?.published ?? 128;
  const scheduledCount = counts?.scheduled ?? 34;
  const inReviewCount = counts?.inReview ?? 9;
  const failedCount = counts?.failed ?? 1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-on-surface">
            Welcome back, {user?.name || 'Admin'}
          </h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            Here is your live workspace overview across content, approvals, and channels.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to={`${base}/studio`}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-on-primary shadow-sm hover:bg-on-primary-container transition-colors"
          >
            <span className="material-symbols-outlined text-base">auto_awesome</span>
            New Content
          </Link>
          <Link
            to={`${base}/approvals`}
            className="inline-flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container-lowest px-5 py-2.5 text-sm font-medium text-on-surface hover:bg-surface-container transition-colors"
          >
            Review Queue
          </Link>
        </div>
      </div>

      {/* Top KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-outline-variant/70 bg-surface-container-lowest p-5">
          <p className="text-xs font-medium text-on-surface-variant">Published</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-success tabular-nums">{publishedCount}</p>
        </div>
        <div className="rounded-xl border border-outline-variant/70 bg-surface-container-lowest p-5">
          <p className="text-xs font-medium text-on-surface-variant">Scheduled</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-primary tabular-nums">{scheduledCount}</p>
        </div>
        <div className="rounded-xl border border-outline-variant/70 bg-surface-container-lowest p-5">
          <p className="text-xs font-medium text-on-surface-variant">In Review</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-warning tabular-nums">{inReviewCount}</p>
        </div>
        <div className="rounded-xl border border-outline-variant/70 bg-surface-container-lowest p-5">
          <p className="text-xs font-medium text-on-surface-variant">Failed / Needs Check</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-error tabular-nums">{failedCount}</p>
        </div>
      </div>

      {/* Main Dashboard Grid (matching UI/2._main_dashboard) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Weekly Engagement Chart */}
        <div className="lg:col-span-7 rounded-xl bg-surface-container-lowest border border-outline-variant/70 p-6 flex flex-col justify-between gap-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-on-surface-variant">Weekly engagement</p>
              <div className="flex items-baseline gap-3 mt-1">
                <span className="font-headline text-2xl font-semibold text-on-surface tabular-nums">142,840</span>
                <span className="text-xs font-medium text-primary tabular-nums">+18.4% vs last week</span>
              </div>
            </div>
            <span className="font-mono text-xs text-on-surface-variant px-3 py-1 rounded-full bg-surface-container-low">
              Dec 9 – Dec 15
            </span>
          </div>

          <div className="grid grid-cols-7 items-end gap-3 h-40 pt-4">
            {MOCK_WEEKLY_BARS.map((bar) => (
              <div key={bar.day} className="flex flex-col items-center gap-2 h-full justify-end">
                <div className={`w-full rounded-t-md ${bar.cls} ${bar.h}`} />
                <span className={`text-xs font-medium ${bar.labelCls}`}>{bar.day}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Active Social Accounts & Workspace Info */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/70 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-headline text-base font-medium text-on-surface">Active social accounts</h2>
              <Link to={`${base}/integrations`} className="text-xs font-medium text-primary hover:underline">
                Manage
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {['Instagram', 'LinkedIn', 'Facebook', 'X (Twitter)'].map((name) => (
                <div key={name} className="flex items-center justify-between rounded-lg bg-surface-container-low px-3 py-2.5">
                  <span className="text-sm text-on-surface">{name}</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-accent" />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/70 p-6">
            <h2 className="font-headline text-base font-medium text-on-surface mb-4">Workspace session</h2>
            <div className="grid grid-cols-3 gap-3 text-sm">
              <div className="rounded-lg bg-surface-container-low p-3">
                <p className="text-xs text-on-surface-variant">Role</p>
                <p className="mt-1 font-medium capitalize text-primary">{user?.role || 'admin'}</p>
              </div>
              <div className="rounded-lg bg-surface-container-low p-3">
                <p className="text-xs text-on-surface-variant">Time Zone</p>
                <p className="mt-1 font-mono text-xs text-on-surface truncate">{user?.timezone || 'UTC'}</p>
              </div>
              <div className="rounded-lg bg-surface-container-low p-3">
                <p className="text-xs text-on-surface-variant">Status</p>
                <div className="mt-1">
                  <StatusBadge status={user?.active ? 'active' : 'inactive'} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Row: Upcoming Scheduled Posts & AI Activity */}
        <div className="lg:col-span-6 rounded-xl bg-surface-container-lowest border border-outline-variant/70 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-headline text-base font-medium text-on-surface">Upcoming scheduled posts</h2>
            <Link to={`${base}/calendar`} className="text-xs font-medium text-primary hover:underline">
              View calendar
            </Link>
          </div>
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-4 p-3 rounded-lg bg-surface-container-low">
              <div className="w-10 h-10 rounded-lg bg-emerald-soft flex items-center justify-center text-primary shrink-0">
                <span className="material-symbols-outlined">campaign</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-on-surface truncate">Deep Dive Thread: Approval Hashing</p>
                <p className="text-xs text-on-surface-variant">LinkedIn • In 2 hours</p>
              </div>
              <StatusBadge status="scheduled" />
            </div>
            <div className="flex items-center gap-4 p-3 rounded-lg bg-surface-container-low">
              <div className="w-10 h-10 rounded-lg bg-warning-container flex items-center justify-center text-warning shrink-0">
                <span className="material-symbols-outlined">article</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-on-surface truncate">Customer Spotlight: Studio Workflow</p>
                <p className="text-xs text-on-surface-variant">X (Twitter) • Tomorrow, 9:30 AM</p>
              </div>
              <StatusBadge status="in_review" />
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-xl bg-surface-container-lowest border border-outline-variant/70 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-headline text-base font-medium text-on-surface">AI-generated content activity</h2>
            <Link to={`${base}/ai-usage`} className="text-xs font-medium text-primary hover:underline">
              AI Usage
            </Link>
          </div>
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between p-3 rounded-lg bg-surface-container-low">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-full bg-emerald-soft text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-base">edit_note</span>
                </span>
                <div>
                  <p className="text-sm font-medium text-on-surface">4 platform variants drafted</p>
                  <p className="text-xs text-on-surface-variant">From "2026 Sustainability Report" blog</p>
                </div>
              </div>
              <span className="font-mono text-xs text-on-surface-variant">12m ago</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-surface-container-low">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-full bg-emerald-soft text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-base">translate</span>
                </span>
                <div>
                  <p className="text-sm font-medium text-on-surface">Localized campaign to ES &amp; DE</p>
                  <p className="text-xs text-on-surface-variant">Brand tone score: 96% match</p>
                </div>
              </div>
              <span className="font-mono text-xs text-on-surface-variant">1h ago</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
