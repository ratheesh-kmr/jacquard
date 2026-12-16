import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart2,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  FileText,
  Home,
  Layers,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  User,
} from 'lucide-react';

const WEEKLY_BARS = [
  { day: 'Mon', prev: 34, curr: 48 },
  { day: 'Tue', prev: 42, curr: 58 },
  { day: 'Wed', prev: 48, curr: 68 },
  { day: 'Thu', prev: 52, curr: 72 },
  { day: 'Fri', prev: 62, curr: 90 },
  { day: 'Sat', prev: 54, curr: 74 },
  { day: 'Sun', prev: 66, curr: 96 },
];

const UPCOMING_POSTS = [
  {
    title: 'Product launch teaser',
    time: 'Tue, 10:00 AM',
    platform: 'IG',
    badgeBg: 'bg-pink-50 text-pink-600 border-pink-200',
    thumbBg: 'from-emerald-100 to-teal-50',
  },
  {
    title: 'Behind the scenes',
    time: 'Wed, 2:00 PM',
    platform: 'in',
    badgeBg: 'bg-sky-50 text-sky-700 border-sky-200',
    thumbBg: 'from-slate-100 to-indigo-50',
  },
  {
    title: 'Tips for higher engagement',
    time: 'Fri, 11:00 AM',
    platform: 'X',
    badgeBg: 'bg-neutral-100 text-neutral-800 border-neutral-200',
    thumbBg: 'from-emerald-50 to-violet-100',
  },
];

const AI_ACTIVITIES = [
  { text: 'Generated 3 post ideas for next week', time: '10 min ago' },
  { text: 'Created a social caption for your product update', time: '26 min ago' },
  { text: 'Drafted a multi-channel campaign plan', time: '47 min ago' },
];

const FEATURES = [
  {
    icon: Sparkles,
    title: 'AI Content Studio',
    description:
      'Draft channel-native posts with live Instagram, LinkedIn, Facebook, and X previews that respect character and media limits.',
  },
  {
    icon: ShieldCheck,
    title: 'Approval Guardrails',
    description:
      'Role-based review queues ensure nothing publishes without manager sign-off, feedback tracking, and brand-tone verification.',
  },
  {
    icon: BarChart2,
    title: 'Unified Analytics',
    description:
      'Track reach, impressions, engagement rate, and per-blog performance across social channels and CMS blogs in one view.',
  },
  {
    icon: FileText,
    title: 'Blog & Campaign Repackaging',
    description:
      'Generate long-form articles with SEO & readability scores, then publish to DEV.to or repackage into social posts.',
  },
  {
    icon: Calendar,
    title: 'Timezone-Aware Scheduling',
    description:
      'Schedule in your local timezone with UTC storage, AI best-time hints, and drag-and-drop calendar rescheduling.',
  },
  {
    icon: Send,
    title: 'Isolated Publishing & Retries',
    description:
      'Per-platform isolation, idempotency keys, exponential backoff, and approval-hash verification at publish time.',
  },
];

export function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#F5F4FA] text-[#171717] font-body antialiased selection:bg-[#E6F8F1] selection:text-[#087F5B]">
      {/* Soft ambient radial glows matching lavender + emerald theme */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[760px] overflow-hidden">
        <div className="absolute left-1/2 top-14 h-[420px] w-[760px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(22,185,129,0.16)_0%,rgba(230,248,241,0.35)_42%,rgba(245,244,250,0)_74%)] blur-2xl" />
        <div className="absolute -left-24 top-40 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(79,70,229,0.08)_0%,transparent_70%)] blur-2xl" />
        <div className="absolute -right-24 top-48 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(22,185,129,0.10)_0%,transparent_70%)] blur-2xl" />
      </div>

      {/* Top Floating Pill Navigation */}
      <header className="sticky top-4 z-40 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <nav
            aria-label="Primary"
            className="flex items-center justify-between gap-4 rounded-full border border-[#E2E1EC]/90 bg-white/85 px-4 py-2.5 shadow-[0_8px_30px_rgba(23,23,23,0.05)] backdrop-blur-xl sm:px-6"
          >
            <Link to="/" className="flex items-center gap-2.5 shrink-0">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#087F5B] text-white shadow-sm">
                <Sparkles className="h-4 w-4" />
              </span>
              <span className="font-display text-lg font-semibold tracking-tight text-[#171717]">
                Jacquard.Ai
              </span>
            </Link>

            <div className="hidden md:flex items-center gap-8">
              <a
                href="#product"
                className="text-sm font-medium text-[#5C5C66] transition-colors hover:text-[#171717]"
              >
                Product
              </a>
              <a
                href="#features"
                className="text-sm font-medium text-[#5C5C66] transition-colors hover:text-[#171717]"
              >
                Features
              </a>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                to="/login"
                className="hidden sm:inline-flex items-center rounded-full border border-[#E2E1EC] bg-white px-4 py-2 text-sm font-medium text-[#171717] transition-colors hover:bg-[#F8F7FC]"
              >
                Sign In
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center justify-center rounded-full bg-[#087F5B] px-5 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#06694B]"
              >
                Get Started
              </Link>
            </div>
          </nav>
        </div>
      </header>

      <main className="relative z-10">
        {/* Hero Section */}
        <section id="product" className="relative mx-auto max-w-6xl px-4 pt-12 pb-10 sm:px-6 sm:pt-16 lg:px-8">
          {/* Decorative dotted curve lines on desktop */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 220"
            className="pointer-events-none absolute inset-x-0 top-24 hidden h-52 w-full text-[#16B981]/35 lg:block"
            fill="none"
          >
            <path
              d="M 10 175 Q 190 125 320 155"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeDasharray="3 5"
            />
            <path
              d="M 860 155 Q 1000 105 1190 165"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeDasharray="3 5"
            />
          </svg>

          {/* Left Floating Status Pill */}
          <div className="pointer-events-none absolute left-2 top-36 hidden -rotate-3 items-center gap-2.5 rounded-2xl border border-[#E2E1EC] bg-white/95 px-4 py-2.5 shadow-[0_14px_34px_rgba(23,23,23,0.08)] backdrop-blur-md lg:flex">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E6F8F1] text-[#087F5B]">
              <Check className="h-3.5 w-3.5" />
            </span>
            <span className="text-sm font-medium text-[#171717]">Content approved</span>
          </div>

          {/* Right Floating Channels Pill */}
          <div className="pointer-events-none absolute right-2 top-28 hidden rotate-2 flex-col gap-1.5 rounded-2xl border border-[#E2E1EC] bg-white/95 px-4 py-2.5 shadow-[0_14px_34px_rgba(23,23,23,0.08)] backdrop-blur-md lg:flex">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#087F5B]" />
              <span className="text-xs font-semibold text-[#171717]">4 channels synced</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-pink-50 text-[10px] font-bold text-pink-600">
                IG
              </span>
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-neutral-900 text-[10px] font-bold text-white">
                X
              </span>
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-sky-600 text-[10px] font-bold text-white">
                in
              </span>
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-emerald-600 text-[9px] font-bold text-white">
                DEV
              </span>
            </div>
          </div>

          {/* Center Hero Copy & CTAs */}
          <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
            <h1 className="font-display text-4xl font-bold tracking-tight text-[#171717] sm:text-5xl lg:text-[56px] lg:leading-[1.08]">
              Your Entire Marketing Workflow.{' '}
              <span className="text-[#087F5B]">Powered by AI.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base text-[#5C5C66] sm:text-lg">
              Create, manage, schedule and analyze your content across every channel from one intelligent workspace.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                to="/app/studio"
                className="inline-flex items-center gap-2 rounded-full bg-[#087F5B] px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(8,127,91,0.25)] transition-all hover:bg-[#06694B]"
              >
                <span>Start Creating</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/app"
                className="inline-flex items-center gap-2 rounded-full border border-[#E2E1EC] bg-white/90 px-6 py-3 text-sm font-semibold text-[#171717] shadow-sm transition-colors hover:bg-white"
              >
                Explore Platform
              </Link>
            </div>
          </div>

          {/* Browser Window Dashboard Mockup */}
          <div className="relative mx-auto mt-12 max-w-5xl">
            {/* Floating "Post scheduled" badge on right edge */}
            <div className="pointer-events-none absolute -right-4 top-28 z-20 hidden -rotate-2 items-center gap-2.5 rounded-2xl border border-[#E2E1EC] bg-white px-4 py-2.5 shadow-[0_16px_36px_rgba(23,23,23,0.10)] xl:flex">
              <Calendar className="h-4 w-4 text-[#5C5C66]" />
              <span className="text-xs font-semibold text-[#171717]">Post scheduled</span>
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#16B981]/20 text-[#087F5B]">
                <Check className="h-3 w-3" />
              </span>
            </div>

            <div className="overflow-hidden rounded-2xl border border-[#E2E1EC] bg-white shadow-[0_24px_64px_rgba(23,23,23,0.08)]">
              {/* macOS Window Chrome */}
              <div className="flex items-center justify-between border-b border-[#EFEFF6] bg-[#FAFAFD] px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-[#FF5F56]" />
                  <span className="h-3 w-3 rounded-full bg-[#FFBD2E]" />
                  <span className="h-3 w-3 rounded-full bg-[#27C93F]" />
                </div>
                <span className="hidden text-xs font-medium text-[#777782] sm:inline">
                  app.jacquard.ai/dashboard
                </span>
                <div className="w-12" />
              </div>

              {/* App Header inside Mockup */}
              <div className="flex items-center justify-between border-b border-[#EFEFF6] px-5 py-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#087F5B] text-white">
                    <Sparkles className="h-3.5 w-3.5" />
                  </span>
                  <span className="font-display text-sm font-semibold text-[#171717]">Jacquard.Ai</span>
                </div>
                <div className="flex items-center gap-3 text-[#5C5C66]">
                  <Bell className="h-4 w-4" />
                  <div className="flex items-center gap-1 rounded-full bg-[#F5F4FA] px-2 py-1">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#E6F8F1] text-[#087F5B]">
                      <User className="h-3 w-3" />
                    </span>
                    <ChevronDown className="h-3 w-3" />
                  </div>
                </div>
              </div>

              {/* Mockup Body: Sidebar + Dashboard Content */}
              <div className="grid grid-cols-1 md:grid-cols-12">
                {/* Left Sidebar */}
                <aside className="hidden border-r border-[#EFEFF6] bg-[#FCFCFE] p-3 md:col-span-3 md:flex md:flex-col md:gap-1 lg:col-span-2">
                  {[
                    { icon: Home, label: 'Dashboard', active: true },
                    { icon: FileText, label: 'Content' },
                    { icon: Calendar, label: 'Calendar' },
                    { icon: Layers, label: 'Channels' },
                    { icon: BarChart2, label: 'Analytics' },
                    { icon: Sparkles, label: 'AI Assistant' },
                    { icon: Settings, label: 'Settings' },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium ${
                          item.active
                            ? 'bg-[#E6F8F1] text-[#087F5B]'
                            : 'text-[#5C5C66]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span>{item.label}</span>
                      </div>
                    );
                  })}
                </aside>

                {/* Main Workspace Area */}
                <div className="space-y-4 bg-[#FAF9FE] p-4 sm:p-5 md:col-span-9 lg:col-span-10">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#171717]">Good morning!</h2>
                    <p className="text-xs text-[#5C5C66]">
                      Here&apos;s what&apos;s happening with your marketing this week.
                    </p>
                  </div>

                  {/* Top Row */}
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                    {/* Weekly Engagement Dual Bar Chart */}
                    <div className="rounded-xl border border-[#E2E1EC] bg-white p-4 lg:col-span-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-sm font-semibold text-[#171717]">
                          <BarChart2 className="h-4 w-4 text-[#5C5C66]" />
                          <span>Weekly Engagement</span>
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F8F1] px-2.5 py-0.5 text-xs font-semibold text-[#087F5B]">
                          <TrendingUp className="h-3 w-3" /> +28%
                        </span>
                      </div>

                      <div className="mt-4 flex items-end gap-3">
                        <div className="hidden flex-col justify-between text-[10px] text-[#777782] sm:flex h-36 pb-5">
                          <span>20K</span>
                          <span>16K</span>
                          <span>12K</span>
                          <span>8K</span>
                          <span>4K</span>
                          <span>0</span>
                        </div>
                        <div className="grid flex-1 grid-cols-7 items-end gap-2 h-36">
                          {WEEKLY_BARS.map((bar) => (
                            <div key={bar.day} className="flex h-full flex-col items-center justify-end gap-1.5">
                              <div className="flex h-full w-full items-end justify-center gap-1">
                                <div
                                  className="w-2.5 rounded-t bg-[#DDD8F3]"
                                  style={{ height: `${bar.prev}%` }}
                                />
                                <div
                                  className="w-2.5 rounded-t bg-[#38D399]"
                                  style={{ height: `${bar.curr}%` }}
                                />
                              </div>
                              <span className="text-[10px] text-[#5C5C66]">{bar.day}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-center gap-4 text-[11px] text-[#5C5C66]">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-[#DDD8F3]" />
                          Previous week
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-[#38D399]" />
                          This week
                        </span>
                      </div>
                    </div>

                    {/* Right Stack: Content Publishing + Active Social Accounts */}
                    <div className="flex flex-col gap-4 lg:col-span-6">
                      <div className="rounded-xl border border-[#E2E1EC] bg-white p-4">
                        <div className="flex items-center gap-1.5 text-sm font-semibold text-[#171717]">
                          <Send className="h-4 w-4 text-[#5C5C66]" />
                          <span>Content Publishing</span>
                        </div>
                        <div className="mt-3 grid grid-cols-4 gap-2">
                          <div className="rounded-lg bg-[#E6F8F1] p-2.5">
                            <p className="font-mono text-lg font-bold text-[#087F5B]">24</p>
                            <p className="text-[11px] text-[#087F5B]">Published</p>
                          </div>
                          <div className="rounded-lg bg-[#F5F4FA] p-2.5">
                            <p className="font-mono text-lg font-bold text-[#171717]">6</p>
                            <p className="text-[11px] text-[#5C5C66]">Scheduled</p>
                          </div>
                          <div className="rounded-lg bg-[#F5F4FA] p-2.5">
                            <p className="font-mono text-lg font-bold text-[#171717]">2</p>
                            <p className="text-[11px] text-[#5C5C66]">In Review</p>
                          </div>
                          <div className="rounded-lg bg-[#F5F4FA] p-2.5">
                            <p className="font-mono text-lg font-bold text-[#171717]">0</p>
                            <p className="text-[11px] text-[#5C5C66]">Drafts</p>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#E2E1EC] bg-white p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5 text-sm font-semibold text-[#171717]">
                            <Layers className="h-4 w-4 text-[#5C5C66]" />
                            <span>Active Social Accounts</span>
                          </div>
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F8F1] px-2 py-0.5 text-[11px] font-medium text-[#087F5B]">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#16B981]" /> 4 active
                          </span>
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {[
                            { name: 'Instagram', tag: 'IG', bg: 'bg-pink-50 text-pink-600' },
                            { name: 'X', tag: 'X', bg: 'bg-neutral-900 text-white' },
                            { name: 'LinkedIn', tag: 'in', bg: 'bg-sky-600 text-white' },
                            { name: 'DEV.to', tag: 'DEV', bg: 'bg-emerald-700 text-white' },
                          ].map((acc) => (
                            <div
                              key={acc.name}
                              className="flex items-center gap-2 rounded-lg border border-[#E2E1EC]/80 bg-[#FAF9FE] px-2.5 py-2"
                            >
                              <span
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded text-[9px] font-bold ${acc.bg}`}
                              >
                                {acc.tag}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-[11px] font-semibold text-[#171717]">{acc.name}</p>
                                <p className="flex items-center gap-1 text-[10px] text-[#5C5C66]">
                                  Connected <span className="h-1.5 w-1.5 rounded-full bg-[#16B981]" />
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Row */}
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                    {/* Upcoming Scheduled Posts */}
                    <div className="rounded-xl border border-[#E2E1EC] bg-white p-4 lg:col-span-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-sm font-semibold text-[#171717]">
                          <Calendar className="h-4 w-4 text-[#5C5C66]" />
                          <span>Upcoming Scheduled Posts</span>
                        </div>
                        <Link
                          to="/app/calendar"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#087F5B] hover:underline"
                        >
                          View Calendar <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                      <div className="mt-3 divide-y divide-[#EFEFF6]">
                        {UPCOMING_POSTS.map((post) => (
                          <div key={post.title} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className={`h-7 w-10 shrink-0 rounded-md bg-gradient-to-br ${post.thumbBg}`} />
                              <span className="truncate text-xs font-medium text-[#171717]">{post.title}</span>
                            </div>
                            <div className="flex items-center gap-2.5 shrink-0">
                              <span
                                className={`inline-flex h-5 w-5 items-center justify-center rounded border text-[9px] font-bold ${post.badgeBg}`}
                              >
                                {post.platform}
                              </span>
                              <span className="text-[11px] text-[#5C5C66]">{post.time}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* AI-Generated Content Activity */}
                    <div className="rounded-xl border border-[#E2E1EC] bg-white p-4 lg:col-span-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-sm font-semibold text-[#171717]">
                          <Sparkles className="h-4 w-4 text-[#087F5B]" />
                          <span>AI-Generated Content Activity</span>
                        </div>
                        <Link
                          to="/app/studio"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#087F5B] hover:underline"
                        >
                          View All <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                      <div className="mt-3 divide-y divide-[#EFEFF6]">
                        {AI_ACTIVITIES.map((act) => (
                          <div key={act.text} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#E6F8F1] text-[#087F5B]">
                                <FileText className="h-3.5 w-3.5" />
                              </span>
                              <span className="truncate text-xs font-medium text-[#171717]">{act.text}</span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-[11px] text-[#777782]">{act.time}</span>
                              <CheckCircle2 className="h-4 w-4 text-[#16B981]" />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Highlights */}
        <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h2 className="font-display text-3xl font-bold text-[#171717]">
                Built for calm, high-output teams
              </h2>
              <p className="mt-2 max-w-2xl text-base text-[#5C5C66]">
                Every stage of your marketing lifecycle lives in one cohesive workspace—from AI brief to final approval.
              </p>
            </div>
            <Link
              to="/app/studio"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#087F5B] hover:underline"
            >
              <span>Open Content Studio</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-2xl border border-[#E2E1EC] bg-white/85 p-6 shadow-sm backdrop-blur-lg transition-shadow hover:shadow-md"
                >
                  <span className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#E6F8F1] text-[#087F5B]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="font-display text-lg font-semibold text-[#171717]">{feat.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#5C5C66]">{feat.description}</p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-[#E2E1EC]/80 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#087F5B] text-white">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <span className="font-display text-sm font-semibold text-[#171717]">Jacquard.Ai</span>
          </div>
          <p className="text-xs text-[#5C5C66]">
            © 2026 Jacquard.Ai Inc. Crafted for modern marketing teams.
          </p>
        </div>
      </footer>
    </div>
  );
}
