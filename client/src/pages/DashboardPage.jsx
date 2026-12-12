import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { StatusBadge } from '../components/ui/StatusBadge';

export function DashboardPage() {
  const { user } = useAuth();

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
