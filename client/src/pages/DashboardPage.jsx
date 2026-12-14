import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { Card } from '../components/ui/Card';
import { StatusBadge } from '../components/ui/StatusBadge';

export function DashboardPage() {
  const { user } = useAuth();
  const { data: counts } = useQuery({
    queryKey: ['dashboard-counts'],
    queryFn: () => api.get('/calendar/dashboard-counts'),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-on-surface">
          Welcome, {user?.name}
        </h1>
        <p className="mt-1 text-sm text-on-surface-variant">
          Your Jacquard.Ai workspace is ready.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card title="Scheduled">
          <p className="font-mono text-2xl font-semibold text-primary">{counts?.scheduled ?? 0}</p>
        </Card>
        <Card title="Published">
          <p className="font-mono text-2xl font-semibold text-success">{counts?.published ?? 0}</p>
        </Card>
        <Card title="In Review">
          <p className="font-mono text-2xl font-semibold text-warning">{counts?.inReview ?? 0}</p>
        </Card>
        <Card title="Failed / Needs Check">
          <p className="font-mono text-2xl font-semibold text-error">{counts?.failed ?? 0}</p>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card title="Role">
          <p className="text-lg font-medium capitalize text-primary">{user?.role}</p>
        </Card>
        <Card title="Time Zone">
          <p className="font-mono text-sm text-on-surface">{user?.timezone}</p>
        </Card>
        <Card title="Status">
          <StatusBadge status={user?.active ? 'active' : 'inactive'} />
        </Card>
      </div>
    </div>
  );
}
