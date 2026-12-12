import { Link } from 'react-router-dom';

export function LandingPage() {
  return (
    <div className="min-h-screen bg-surface text-on-surface">
      <header className="mx-auto flex max-w-[1200px] items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-emerald-accent to-primary text-white">
            <span className="material-symbols-outlined text-[20px]">auto_awesome</span>
          </div>
          <span className="font-display text-xl font-semibold">Jacquard.Ai</span>
        </div>
        <Link
          to="/login"
          className="rounded-full bg-primary px-5 py-2 text-label-lg text-on-primary shadow-sm hover:bg-emerald-dark"
        >
          Sign in
        </Link>
      </header>

      <main className="mx-auto max-w-[1200px] px-6 py-16 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-soft px-4 py-1.5 text-label-md text-primary">
          <span className="material-symbols-outlined text-[16px]">verified</span>
          Approval-First AI Marketing Automation
        </span>
        <h1 className="mx-auto mt-6 max-w-3xl font-display text-display-lg-mobile sm:text-display-lg">
          Publish everywhere, with zero unapproved posts.
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-body-lg text-on-surface-variant">
          Draft with brand guardrails, preview per-platform limits in real time, route through role-based approvals, and schedule across X, LinkedIn, Instagram, Facebook, and WordPress.
        </p>
        <div className="mt-8 flex justify-center gap-4">
          <Link
            to="/login"
            className="rounded-full bg-primary px-7 py-3 text-label-lg text-on-primary shadow-md hover:bg-emerald-dark"
          >
            Open Workspace
          </Link>
        </div>
        <div className="mt-14 overflow-hidden rounded-2xl border border-outline-variant bg-white/75 p-2 shadow-xl backdrop-blur-xl">
          <img src="/design/img_1.png" alt="Jacquard.Ai Workspace" className="w-full rounded-xl object-cover" />
        </div>
      </main>
    </div>
  );
}
