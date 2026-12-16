import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { NotificationsBell } from './NotificationsBell';
import { can, getWorkspaceHome } from '../../../../shared/permissions';

const NAV_ITEMS = [
  { path: '', label: 'Overview', permission: 'dashboard', end: true },
  { path: 'studio', label: 'Content Studio', permission: 'studio' },
  { path: 'calendar', label: 'Calendar', permission: 'calendar' },
  { path: 'blog', label: 'Blog Manager', permission: 'blog' },
  { path: 'integrations', label: 'Social Accounts', permission: 'integrations' },
  { path: 'analytics', label: 'Analytics', permission: 'analytics' },
  { path: 'approvals', label: 'Approvals', permission: 'approvals' },
  { path: 'team', label: 'Team', permission: 'team' },
  { path: 'ai-usage', label: 'AI Usage', permission: 'ai-usage' },
  { path: 'brand', label: 'Brand Settings', permission: 'brand' },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const base = getWorkspaceHome(user?.role);
  const visibleNav = NAV_ITEMS.filter((item) => can(user?.role, item.permission));

  async function handleLogout() {
    setMobileMenuOpen(false);
    await logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen bg-surface text-on-surface overflow-x-hidden">
      {/* Floating Top Pill Bar */}
      <header className="sticky top-3 z-40 mx-auto max-w-[1440px] px-3 sm:px-6">
        <div className="glass-panel flex items-center justify-between gap-2 rounded-full px-3 py-2 sm:px-4 sm:py-2.5 shadow-sm">
          <div className="flex items-center gap-2 shrink-0 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex items-center justify-center rounded-full p-1.5 text-on-surface-variant hover:bg-surface-container hover:text-on-surface md:hidden"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <img src="/logo.jpg" alt="Jacquard.Ai" className="h-7 w-7 sm:h-8 sm:w-8 rounded-full object-cover shadow-sm shrink-0" />
            <span className="font-display text-sm sm:text-base font-semibold tracking-tight truncate">Jacquard.Ai</span>
          </div>

          <nav className="hidden xl:flex items-center gap-0.5 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {visibleNav.map(({ path, label, end }) => (
              <NavLink
                key={path || 'overview'}
                to={path ? `${base}/${path}` : base}
                end={end}
                className={({ isActive }) =>
                  `whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <NotificationsBell />
            <NavLink
              to={`${base}/profile`}
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-surface-container px-2.5 py-1.5 sm:px-3 text-label-md text-on-surface hover:bg-surface-container-high"
            >
              <span className="max-w-[72px] sm:max-w-none truncate">{user?.name?.split(' ')[0] || 'Profile'}</span>
              <span className="hidden sm:inline-block rounded-full bg-emerald-soft px-2 py-0.5 text-[11px] font-medium capitalize text-primary">
                {user?.role}
              </span>
            </NavLink>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center rounded-full p-2 text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu (< md) */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="glass-panel mt-2 flex flex-col gap-1 rounded-2xl p-3 shadow-lg md:hidden"
          >
            {visibleNav.map(({ path, label, end }) => (
              <NavLink
                key={path || 'overview'}
                to={path ? `${base}/${path}` : base}
                end={end}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `w-full rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
            <div className="mt-1 border-t border-outline-variant pt-2 flex items-center justify-between px-2">
              <span className="text-xs text-on-surface-variant capitalize">Role: {user?.role}</span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#DC2626] hover:bg-error-container/40"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          </nav>
        )}

        {/* Tablet Scrollable Pill Bar (md to xl) */}
        <nav
          aria-label="Tablet navigation"
          className="glass-panel mt-2 hidden md:flex xl:hidden items-center gap-1 overflow-x-auto rounded-full px-3 py-1.5 shadow-sm [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
          {visibleNav.map(({ path, label, end }) => (
            <NavLink
              key={path || 'overview'}
              to={path ? `${base}/${path}` : base}
              end={end}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-full px-3.5 py-1.5 text-label-md transition-colors ${
                  isActive
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
}
