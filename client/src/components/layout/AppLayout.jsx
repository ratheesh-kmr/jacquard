import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  PenSquare,
  CheckSquare,
  Palette,
  Users,
  UserCircle,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui/Button';
import { NotificationsBell } from './NotificationsBell';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'manager', 'creator'] },
  { to: '/content', label: 'Content', icon: FileText, roles: ['admin', 'manager', 'creator'] },
  { to: '/studio', label: 'Composer', icon: PenSquare, roles: ['admin', 'manager', 'creator'] },
  { to: '/approvals', label: 'Review Queue', icon: CheckSquare, roles: ['admin', 'manager', 'creator'] },
  { to: '/brand', label: 'Brand Settings', icon: Palette, roles: ['admin', 'manager', 'creator'] },
  { to: '/team', label: 'Team & Roles', icon: Users, roles: ['admin'] },
  { to: '/profile', label: 'Profile', icon: UserCircle, roles: ['admin', 'manager', 'creator'] },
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
    <div className="min-h-screen bg-surface text-on-surface flex">
      <aside className="glass-panel m-4 mr-0 hidden w-64 flex-col justify-between rounded-2xl p-5 md:flex">
        <div>
          <div className="mb-8 flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-emerald-accent to-primary shadow-sm" />
            <span className="font-display text-lg font-semibold tracking-tight">Jacquard.Ai</span>
          </div>
          <nav className="space-y-1.5">
            {visibleNav.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-on-surface-variant hover:bg-surface-container'
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="space-y-2 border-t border-outline-variant pt-4">
          <NotificationsBell />
          <div className="mb-3 px-1">
            <p className="text-sm font-medium text-on-surface">{user?.name}</p>
            <p className="text-xs capitalize text-muted-slate">{user?.role}</p>
          </div>
          <Button variant="ghost" size="sm" className="w-full justify-start" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        </div>
      </aside>

      <main className="flex-1 p-4 md:p-8">
        <div className="mx-auto max-w-5xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
