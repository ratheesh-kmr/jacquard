import { useEffect, useState } from 'react';
import { Bell, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { getWorkspaceHome } from '../../../../shared/permissions';

export function NotificationsBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const navigate = useNavigate();
  const { user } = useAuth();

  async function load() {
    try {
      const data = await api.get('/api/notifications');
      setItems(data.notifications || []);
      setUnread(data.unreadCount || 0);
    } catch {
      // ignore polling errors
    }
  }

  useEffect(() => {
    load();
    const id = setInterval(load, 15000);
    return () => clearInterval(id);
  }, []);

  async function markAllRead() {
    await api.post('/api/notifications/read-all', {});
    load();
  }

  function resolveNotificationTarget(n) {
    const base = getWorkspaceHome(user?.role);

    if (n.type === 'review_requested' && ['admin', 'manager'].includes(user?.role)) {
      return `${base}/approvals`;
    }

    if (n.link) {
      if (n.link.startsWith('/app/')) return n.link;
      if (n.link === '/integrations' && user?.role === 'creator') return base;
      return `${base}${n.link.startsWith('/') ? '' : '/'}${n.link}`;
    }

    if (n.contentId) {
      const cid = typeof n.contentId === 'object' ? n.contentId._id : n.contentId;
      const ctype = typeof n.contentId === 'object' ? n.contentId.type : null;
      if (ctype === 'article') return `${base}/blog`;
      if (cid) return `${base}/studio/${cid}`;
    }

    return base;
  }

  async function handleClick(n) {
    try {
      if (!n.read) {
        await api.patch(`/api/notifications/${n._id}/read`, {});
      }
    } catch {
      // ignore read-mark error so navigation still works
    }
    setOpen(false);
    navigate(resolveNotificationTarget(n));
    load();
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-label-md text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
        aria-label="Notifications"
      >
        <Bell className="h-4 w-4" />
        {unread > 0 && (
          <span className="rounded-full bg-primary px-1.5 py-0.5 text-[11px] font-semibold text-white">
            {unread}
          </span>
        )}
      </button>

      {open && (
        <div className="glass-panel absolute right-0 top-12 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-2xl p-3 shadow-xl">
          <div className="mb-2 flex items-center justify-between border-b border-outline-variant pb-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
              Notifications
            </span>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="flex items-center gap-1 text-xs text-primary hover:underline"
              >
                <Check className="h-3 w-3" /> Mark all read
              </button>
            )}
          </div>
          <div className="max-h-64 space-y-1.5 overflow-y-auto">
            {items.length === 0 ? (
              <p className="py-4 text-center text-xs text-on-surface-variant">No notifications yet.</p>
            ) : (
              items.map((n) => (
                <button
                  key={n._id}
                  type="button"
                  onClick={() => handleClick(n)}
                  className={`w-full rounded-xl p-2 text-left text-xs transition-colors ${
                    n.read ? 'hover:bg-surface-container' : 'bg-emerald-soft/60 hover:bg-emerald-soft'
                  }`}
                >
                  <p className="font-semibold text-on-surface">{n.title}</p>
                  <p className="mt-0.5 text-on-surface-variant">{n.message}</p>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
