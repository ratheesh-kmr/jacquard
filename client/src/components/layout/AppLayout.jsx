import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { NotificationsBell } from './NotificationsBell';

const NAV_ITEMS = [
  { to: '/app/dashboard', label: 'Overview', roles: ['admin', 'manager', 'creator'] },
  { to: '/app/studio', label: 'Content Studio', roles: ['admin', 'manager', 'creator'] },
  { to: '/app/calendar', label: 'Calendar', roles: ['admin', 'manager', 'creator'] },
  { to: '/app/blog', label: 'Blog Manager', roles: ['admin', 'manager', 'creator'] },
  { to: '/app/integrations', label: 'Social Accounts', roles: ['admin', 'manager'] },
  { to: '/app/analytics', label: 'Analytics', roles: ['admin', 'manager', 'creator'] },
  { to: '/app/approvals', label: 'Team & Approvals', roles: ['admin', 'manager', 'creator'] },
  { to: '/app/brand', label: 'Brand Settings', roles: ['admin', 'manager', 'creator'] },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user?.role));

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen bg-surface text-on-surface">
      {/* Floating Top Pill Bar */}
      <header className="sticky top-4 z-40 mx-auto max-w-[1440px] px-4 sm:px-6">
        <div className="glass-panel flex items-center justify-between gap-3 rounded-full px-4 py-2.5 shadow-sm">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-emerald-accent to-primary text-white shadow-sm">
              <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
            </div>
            <span className="font-display text-base font-semibold tracking-tight">Jacquard.Ai</span>
          </div>

          <nav className="hidden xl:flex items-center gap-1 overflow-x-auto">
            {visibleNav.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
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

          <div className="flex items-center gap-2 shrink-0">
            <NotificationsBell />
            <NavLink
              to="/app/profile"
              className="inline-flex items-center gap-2 rounded-full bg-surface-container px-3 py-1.5 text-label-md text-on-surface hover:bg-surface-container-high"
            >
              <span>{user?.name?.split(' ')[0] || 'Profile'}</span>
              <span className="rounded-full bg-emerald-soft px-2 py-0.5 text-[11px] font-medium capitalize text-primary">
                {user?.role}
              </span>
            </NavLink>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-full p-1.5 text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
              title="Sign out"
            >
              <span className="material-symbols-outlined text-[20px]">logout</span>
            </button>
          </div>
        </div>

        <nav className="glass-panel mt-2 flex items-center gap-1 overflow-x-auto rounded-full px-3 py-1.5 shadow-sm xl:hidden">
          {visibleNav.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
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

      <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
}
