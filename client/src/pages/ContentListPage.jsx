import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { api } from '../lib/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { StatusBadge } from '../components/ui/StatusBadge';
import { LoadingState, EmptyState } from '../components/ui/States';

const STATUSES = ['', 'draft', 'in_review', 'approved', 'scheduled', 'published', 'failed'];

export function ContentListPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [search, setSearch] = useState('');

  async function load() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (status) params.set('status', status);
      if (type) params.set('type', type);
      if (search.trim()) params.set('search', search.trim());
      const data = await api.get(`/api/content?${params.toString()}`);
      setItems(data.items || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [status, type]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold">Content</h1>
          <p className="text-sm text-on-surface-variant">Manage drafts, reviews, and scheduled posts.</p>
        </div>
        <Link to="/studio">
          <Button>
            <Plus className="h-4 w-4" /> New Content
          </Button>
        </Link>
      </div>

      <Card className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-on-surface-variant" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && load()}
            placeholder="Search title or body..."
            className="w-full rounded-xl border border-outline-variant bg-white/80 py-2 pl-9 pr-3 text-sm outline-none focus:border-primary"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-xl border border-outline-variant bg-white/80 px-3 py-2 text-sm"
        >
          {STATUSES.map((s) => (
            <option key={s || 'all'} value={s}>
              {s ? s.replace('_', ' ') : 'All statuses'}
            </option>
          ))}
        </select>
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="rounded-xl border border-outline-variant bg-white/80 px-3 py-2 text-sm"
        >
          <option value="">All types</option>
          <option value="post">Post</option>
          <option value="article">Article</option>
        </select>
        <Button variant="secondary" size="sm" onClick={load}>
          Filter
        </Button>
      </Card>

      {loading ? (
        <LoadingState label="Loading content..." />
      ) : items.length === 0 ? (
        <EmptyState title="No content found" description="Create your first post or article in the Composer." />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Link key={item._id} to={`/studio/${item._id}`} className="block">
              <Card className="flex items-center justify-between gap-4 transition hover:border-primary/40">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-surface-container px-2 py-0.5 text-[11px] font-medium uppercase text-on-surface-variant">
                      {item.type}
                    </span>
                    <h3 className="truncate font-medium text-on-surface">{item.title || 'Untitled'}</h3>
                  </div>
                  <p className="mt-1 truncate text-sm text-on-surface-variant">{item.body}</p>
                  <p className="mt-1 text-xs text-on-surface-variant">
                    By {item.createdBy?.name || 'Unknown'} · v{item.version}
                  </p>
                </div>
                <StatusBadge status={item.status} />
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
