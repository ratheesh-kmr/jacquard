import { Link } from 'react-router-dom';

export function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-surface text-on-surface font-body antialiased selection:bg-emerald-soft selection:text-primary">
      {/* Top Floating Pill Navigation */}
      <header className="sticky top-0 z-40 pt-gutter-lg px-gutter-md md:px-page-margin">
        <div className="max-w-7xl mx-auto">
          <nav
            aria-label="Primary"
            className="flex items-center justify-between gap-gutter-md px-gutter-lg py-3 rounded-full bg-surface-container-lowest/80 backdrop-blur-xl border border-outline-variant/80 shadow-sm"
          >
            <Link to="/" className="flex items-center gap-2.5 shrink-0">
              <span className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-on-primary shadow-sm">
                <span className="material-symbols-outlined text-title-md">auto_awesome</span>
              </span>
              <span className="font-headline text-title-md text-on-surface tracking-tight">Jacquard.Ai</span>
            </Link>

            <div className="hidden md:flex items-center gap-gutter-lg">
              <a
                href="#product"
                className="font-label text-label-lg text-on-surface-variant hover:text-on-surface transition-colors duration-state-change"
              >
                Product
              </a>
              <a
                href="#features"
                className="font-label text-label-lg text-on-surface-variant hover:text-on-surface transition-colors duration-state-change"
              >
                Features
              </a>
            </div>

            <div className="flex items-center gap-gutter-sm shrink-0">
              <Link
                to="/login"
                className="hidden sm:inline-flex items-center px-gutter-md py-2 rounded-full font-label text-label-lg text-on-surface hover:bg-surface-container transition-colors duration-state-change"
              >
                Sign In
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded-full bg-primary text-on-primary hover:bg-on-primary-container transition-colors duration-state-change shadow-sm"
              >
                <span className="font-label text-label-lg">Get Started</span>
              </Link>
            </div>
          </nav>
        </div>
      </header>

      {/* Hero Section with Glossy 3D Emerald Fluid Ribbon */}
      <main className="relative">
        <section id="product" className="relative pt-16 pb-48 md:pt-24 md:pb-64 px-gutter-md md:px-page-margin">
          <div className="pointer-events-none absolute inset-x-0 top-6 flex justify-center overflow-hidden">
            <div className="relative w-full max-w-6xl h-[460px] md:h-[560px] rounded-2xl overflow-hidden opacity-90 bg-gradient-to-br from-emerald-soft via-surface-container-low to-secondary-container">
              <div className="absolute inset-0 bg-gradient-to-b from-surface/85 via-surface/75 to-surface" />
            </div>
          </div>

          <div className="relative z-10 max-w-4xl mx-auto text-center flex flex-col items-center gap-gutter-lg">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-surface-container-lowest/90 backdrop-blur-md border border-outline-variant shadow-sm">
              <span className="w-2 h-2 rounded-full bg-emerald-accent" />
              <span className="font-label text-label-md text-on-surface">Intelligent Content &amp; Social Automation</span>
            </div>

            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface text-balance max-w-3xl">
              Your Entire Marketing Workflow. Powered by AI.
            </h1>

            <p className="font-body text-body-lg text-on-surface text-pretty max-w-2xl">
              Create, manage, schedule and analyze your content across every channel from one intelligent workspace.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-gutter-md pt-gutter-xs">
              <Link
                to="/app/studio"
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-3.5 rounded-full bg-primary text-on-primary hover:bg-on-primary-container transition-colors duration-state-change shadow-md"
              >
                <span className="font-label text-label-lg">Start Creating</span>
                <span className="material-symbols-outlined text-title-md">arrow_forward</span>
              </Link>
              <Link
                to="/app"
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-3.5 rounded-full bg-surface-container-lowest/80 backdrop-blur-xl border border-outline-variant text-on-surface hover:bg-surface-container-lowest transition-colors duration-state-change shadow-sm"
              >
                <span className="font-label text-label-lg">Explore Platform</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Overlapping Translucent Glassmorphic Dashboard Preview */}
        <section aria-label="Platform preview" className="relative z-20 -mt-36 md:-mt-48 px-gutter-md md:px-page-margin pb-section">
          <div className="max-w-7xl mx-auto rounded-2xl bg-surface-container-lowest/75 backdrop-blur-2xl border border-surface-container-lowest shadow-xl p-gutter-lg md:p-gutter-xl">
            {/* Preview Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-lg border-b border-outline-variant/60">
              <div className="flex items-center gap-gutter-md">
                <span className="w-3 h-3 rounded-full bg-surface-container-highest" />
                <span className="w-3 h-3 rounded-full bg-surface-container-highest" />
                <span className="w-3 h-3 rounded-full bg-emerald-accent" />
                <span className="font-label text-label-md text-on-surface-variant ml-2">
                  Jacquard Studio • Live Workspace Preview
                </span>
              </div>
              <div className="flex items-center gap-gutter-sm">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                  <span className="font-label text-label-md">4 channels synced</span>
                </span>
              </div>
            </div>

            {/* Preview Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg pt-gutter-lg">
              {/* Weekly Engagement Chart */}
              <div className="lg:col-span-7 rounded-xl bg-surface-container-lowest/85 border border-outline-variant/70 p-gutter-lg flex flex-col justify-between gap-gutter-lg">
                <div className="flex items-start justify-between gap-gutter-md">
                  <div>
                    <p className="font-label text-label-md text-on-surface-variant">Weekly engagement</p>
                    <div className="flex items-baseline gap-gutter-sm mt-1">
                      <span className="font-headline text-headline-lg text-on-surface tabular-nums">142,840</span>
                      <span className="font-label text-label-md text-primary tabular-nums">+18.4% vs last week</span>
                    </div>
                  </div>
                  <span className="font-mono text-mono-sm text-on-surface-variant px-3 py-1 rounded-full bg-surface-container-low">
                    Dec 5 – Dec 11
                  </span>
                </div>

                {/* Minimal Bar Chart */}
                <div className="grid grid-cols-7 items-end gap-gutter-sm h-40 pt-gutter-md">
                  {[
                    { day: 'Mon', h: 'h-[42%]', cls: 'bg-surface-container-high', labelCls: 'text-on-surface-variant' },
                    { day: 'Tue', h: 'h-[58%]', cls: 'bg-surface-container-high', labelCls: 'text-on-surface-variant' },
                    { day: 'Wed', h: 'h-[72%]', cls: 'bg-emerald-soft border border-emerald-accent/40', labelCls: 'text-on-surface-variant' },
                    { day: 'Thu', h: 'h-[61%]', cls: 'bg-surface-container-high', labelCls: 'text-on-surface-variant' },
                    { day: 'Fri', h: 'h-[92%]', cls: 'bg-emerald-accent', labelCls: 'text-on-surface' },
                    { day: 'Sat', h: 'h-[54%]', cls: 'bg-surface-container-high', labelCls: 'text-on-surface-variant' },
                    { day: 'Sun', h: 'h-[76%]', cls: 'bg-emerald-soft border border-emerald-accent/40', labelCls: 'text-on-surface-variant' },
                  ].map((bar) => (
                    <div key={bar.day} className="flex flex-col items-center gap-2 h-full justify-end">
                      <div className={`w-full rounded-t-md ${bar.cls} ${bar.h}`} />
                      <span className={`font-label text-label-md ${bar.labelCls}`}>{bar.day}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Column: Publishing Status + Active Social Accounts */}
              <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
                <div className="rounded-xl bg-surface-container-lowest/85 border border-outline-variant/70 p-gutter-lg">
                  <div className="flex items-center justify-between mb-gutter-md">
                    <h2 className="font-headline text-headline-sm text-on-surface">Content publishing status</h2>
                    <span className="material-symbols-outlined text-primary">schedule_send</span>
                  </div>
                  <div className="grid grid-cols-3 gap-gutter-sm">
                    <div className="rounded-lg bg-surface-container-low p-3">
                      <p className="font-label text-label-md text-on-surface-variant">Published</p>
                      <p className="font-headline text-headline-md text-on-surface tabular-nums mt-1">128</p>
                    </div>
                    <div className="rounded-lg bg-emerald-soft/70 p-3">
                      <p className="font-label text-label-md text-primary">Scheduled</p>
                      <p className="font-headline text-headline-md text-primary tabular-nums mt-1">34</p>
                    </div>
                    <div className="rounded-lg bg-surface-container-low p-3">
                      <p className="font-label text-label-md text-on-surface-variant">In Review</p>
                      <p className="font-headline text-headline-md text-on-surface tabular-nums mt-1">9</p>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-surface-container-lowest/85 border border-outline-variant/70 p-gutter-lg">
                  <h2 className="font-headline text-headline-sm text-on-surface mb-gutter-md">Active social accounts</h2>
                  <div className="grid grid-cols-2 gap-gutter-sm">
                    {['Instagram', 'LinkedIn', 'Facebook', 'X (Twitter)'].map((name) => (
                      <div key={name} className="flex items-center justify-between rounded-lg bg-surface-container-low px-3 py-2.5">
                        <span className="font-body text-body-sm text-on-surface">{name}</span>
                        <span className="w-2 h-2 rounded-full bg-emerald-accent" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bottom Row: Upcoming Scheduled Posts & AI-Generated Content Activity */}
              <div className="lg:col-span-6 rounded-xl bg-surface-container-lowest/85 border border-outline-variant/70 p-gutter-lg">
                <div className="flex items-center justify-between mb-gutter-md">
                  <h2 className="font-headline text-headline-sm text-on-surface">Upcoming scheduled posts</h2>
                  <Link to="/app/calendar" className="font-label text-label-md text-primary hover:underline">
                    View calendar
                  </Link>
                </div>
                <div className="flex flex-col gap-gutter-sm">
                  <div className="flex items-center gap-gutter-md p-2.5 rounded-lg bg-surface-container-low">
                    <div className="w-12 h-12 rounded-sm bg-emerald-soft flex items-center justify-center text-primary shrink-0">
                      <span className="material-symbols-outlined">campaign</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-body text-body-md text-on-surface truncate">Winter hardware launch teaser</p>
                      <p className="font-body text-body-sm text-on-surface-variant">Instagram • Today, 2:00 PM</p>
                    </div>
                    <span className="font-label text-label-md px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-container shrink-0">
                      Approved
                    </span>
                  </div>
                  <div className="flex items-center gap-gutter-md p-2.5 rounded-lg bg-surface-container-low">
                    <div className="w-12 h-12 rounded-sm bg-warning-container flex items-center justify-center text-warning shrink-0">
                      <span className="material-symbols-outlined">article</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-body text-body-md text-on-surface truncate">How our editorial team ships 3x faster</p>
                      <p className="font-body text-body-sm text-on-surface-variant">LinkedIn • Tomorrow, 9:30 AM</p>
                    </div>
                    <span className="font-label text-label-md px-2.5 py-1 rounded-full bg-warning-container text-on-warning-container shrink-0">
                      In review
                    </span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 rounded-xl bg-surface-container-lowest/85 border border-outline-variant/70 p-gutter-lg">
                <div className="flex items-center justify-between mb-gutter-md">
                  <h2 className="font-headline text-headline-sm text-on-surface">AI-generated content activity</h2>
                  <span className="material-symbols-outlined text-primary">auto_awesome</span>
                </div>
                <div className="flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-surface-container-low">
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-full bg-emerald-soft text-primary flex items-center justify-center">
                        <span className="material-symbols-outlined text-title-md">edit_note</span>
                      </span>
                      <div>
                        <p className="font-body text-body-md text-on-surface">4 platform variants drafted</p>
                        <p className="font-body text-body-sm text-on-surface-variant">From "2026 Sustainability Report" blog</p>
                      </div>
                    </div>
                    <span className="font-mono text-mono-sm text-on-surface-variant">12m ago</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-surface-container-low">
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-full bg-emerald-soft text-primary flex items-center justify-center">
                        <span className="material-symbols-outlined text-title-md">translate</span>
                      </span>
                      <div>
                        <p className="font-body text-body-md text-on-surface">Localized campaign to ES &amp; DE</p>
                        <p className="font-body text-body-sm text-on-surface-variant">Brand tone score: 96% match</p>
                      </div>
                    </div>
                    <span className="font-mono text-mono-sm text-on-surface-variant">1h ago</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Highlights */}
        <section id="features" className="max-w-7xl mx-auto px-gutter-md md:px-page-margin py-section">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-lg mb-gutter-xl">
            <div>
              <h2 className="font-headline text-headline-lg text-on-surface">Built for calm, high-output teams</h2>
              <p className="font-body text-body-lg text-on-surface-variant mt-2 max-w-2xl">
                Every stage of your marketing lifecycle lives in one cohesive workspace—from AI brief to final approval.
              </p>
            </div>
            <Link to="/app/studio" className="font-label text-label-lg text-primary hover:underline inline-flex items-center gap-1.5">
              <span>Open Content Studio</span>
              <span className="material-symbols-outlined text-title-md">arrow_forward</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
            <div className="rounded-xl bg-surface-container-lowest/80 backdrop-blur-lg border border-outline-variant p-gutter-lg">
              <span className="w-10 h-10 rounded-full bg-emerald-soft text-primary inline-flex items-center justify-center mb-gutter-md">
                <span className="material-symbols-outlined">auto_awesome</span>
              </span>
              <h3 className="font-headline text-headline-sm text-on-surface mb-2">AI Content Studio</h3>
              <p className="font-body text-body-md text-on-surface-variant">
                Draft channel-native posts with live Instagram, LinkedIn, Facebook, and X previews that respect character and media limits.
              </p>
            </div>

            <div className="rounded-xl bg-surface-container-lowest/80 backdrop-blur-lg border border-outline-variant p-gutter-lg">
              <span className="w-10 h-10 rounded-full bg-emerald-soft text-primary inline-flex items-center justify-center mb-gutter-md">
                <span className="material-symbols-outlined">verified_user</span>
              </span>
              <h3 className="font-headline text-headline-sm text-on-surface mb-2">Approval Guardrails</h3>
              <p className="font-body text-body-md text-on-surface-variant">
                Role-based review queues ensure nothing publishes without manager sign-off and brand-tone verification.
              </p>
            </div>

            <div className="rounded-xl bg-surface-container-lowest/80 backdrop-blur-lg border border-outline-variant p-gutter-lg">
              <span className="w-10 h-10 rounded-full bg-emerald-soft text-primary inline-flex items-center justify-center mb-gutter-md">
                <span className="material-symbols-outlined">insights</span>
              </span>
              <h3 className="font-headline text-headline-sm text-on-surface mb-2">Unified Analytics</h3>
              <p className="font-body text-body-md text-on-surface-variant">
                Track reach, engagement rate, and best posting times across social channels and CMS blogs in one view.
              </p>
            </div>

            <div className="rounded-xl bg-surface-container-lowest/80 backdrop-blur-lg border border-outline-variant p-gutter-lg">
              <span className="w-10 h-10 rounded-full bg-emerald-soft text-primary inline-flex items-center justify-center mb-gutter-md">
                <span className="material-symbols-outlined">article</span>
              </span>
              <h3 className="font-headline text-headline-sm text-on-surface mb-2">Blog &amp; Campaign Repackaging</h3>
              <p className="font-body text-body-md text-on-surface-variant">
                Generate long-form articles with SEO &amp; readability scores, then repackage into platform-ready social posts.
              </p>
            </div>

            <div className="rounded-xl bg-surface-container-lowest/80 backdrop-blur-lg border border-outline-variant p-gutter-lg">
              <span className="w-10 h-10 rounded-full bg-emerald-soft text-primary inline-flex items-center justify-center mb-gutter-md">
                <span className="material-symbols-outlined">calendar_month</span>
              </span>
              <h3 className="font-headline text-headline-sm text-on-surface mb-2">Timezone-Aware Scheduling</h3>
              <p className="font-body text-body-md text-on-surface-variant">
                Schedule in your local timezone with UTC storage, AI best-time hints, and drag-and-drop calendar rescheduling.
              </p>
            </div>

            <div className="rounded-xl bg-surface-container-lowest/80 backdrop-blur-lg border border-outline-variant p-gutter-lg">
              <span className="w-10 h-10 rounded-full bg-emerald-soft text-primary inline-flex items-center justify-center mb-gutter-md">
                <span className="material-symbols-outlined">sync_lock</span>
              </span>
              <h3 className="font-headline text-headline-sm text-on-surface mb-2">Isolated Publishing &amp; Retries</h3>
              <p className="font-body text-body-md text-on-surface-variant">
                Per-platform isolation, idempotency keys, exponential backoff, and approval-hash verification at publish time.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-outline-variant/60 py-gutter-xl px-gutter-md md:px-page-margin">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-on-primary">
              <span className="material-symbols-outlined text-label-md">auto_awesome</span>
            </span>
            <span className="font-headline text-label-lg text-on-surface">Jacquard.Ai</span>
          </div>
          <p className="font-body text-body-sm text-on-surface-variant">
            © 2026 Jacquard.Ai Inc. Crafted for modern marketing teams.
          </p>
        </div>
      </footer>
    </div>
  );
}
