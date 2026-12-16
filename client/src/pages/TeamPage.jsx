import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../lib/api';
import { Card } from '../components/ui/Card';
import { Table } from '../components/ui/Table';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Modal } from '../components/ui/Modal';
import { StatusBadge } from '../components/ui/StatusBadge';
import { LoadingState, ErrorState } from '../components/ui/States';
import { useToast } from '../components/ui/Toast';

export function TeamPage() {
  const queryClient = useQueryClient();
  const { addToast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'creator' });

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['users'],
    queryFn: () => apiFetch('/api/users'),
  });

  async function handleInvite(e) {
    e.preventDefault();
    try {
      await apiFetch('/api/users/invite', { method: 'POST', body: JSON.stringify(form) });
      addToast('User invited');
      setOpen(false);
      setForm({ name: '', email: '', password: '', role: 'creator' });
      queryClient.invalidateQueries({ queryKey: ['users'] });
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  async function handleRoleChange(id, role) {
    try {
      await apiFetch(`/api/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) });
      addToast('Role updated');
      queryClient.invalidateQueries({ queryKey: ['users'] });
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  async function handleToggleActive(id, active) {
    try {
      await apiFetch(`/api/users/${id}/active`, { method: 'PATCH', body: JSON.stringify({ active }) });
      addToast(active ? 'User activated' : 'User deactivated');
      queryClient.invalidateQueries({ queryKey: ['users'] });
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  if (isLoading) return <LoadingState label="Loading team..." />;
  if (error) return <ErrorState message={error.message} onRetry={refetch} />;

  const users = data?.users || [];
  const totalPublishedPosts = users.reduce((acc, u) => acc + (u.stats?.publishedPosts || 0), 0);
  const totalPublishedBlogs = users.reduce((acc, u) => acc + (u.stats?.publishedBlogs || 0), 0);
  const totalPublishedAll = totalPublishedPosts + totalPublishedBlogs;

  const columns = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    {
      key: 'role',
      header: 'Role',
      render: (row) => (
        <Select
          value={row.role}
          onChange={(e) => handleRoleChange(row.id, e.target.value)}
          options={[
            { value: 'admin', label: 'Admin' },
            { value: 'manager', label: 'Manager' },
            { value: 'creator', label: 'Creator' },
          ]}
        />
      ),
    },
    {
      key: 'publishedPosts',
      header: 'Published Posts',
      render: (row) => (
        <span className="font-mono text-sm font-medium text-on-surface">
          {row.stats?.publishedPosts ?? 0}
        </span>
      ),
    },
    {
      key: 'publishedBlogs',
      header: 'Published Blogs',
      render: (row) => (
        <span className="font-mono text-sm font-medium text-on-surface">
          {row.stats?.publishedBlogs ?? 0}
        </span>
      ),
    },
    {
      key: 'totalPublished',
      header: 'Total Published',
      render: (row) => (
        <span className="font-mono text-sm font-semibold text-primary">
          {row.stats?.totalPublished ?? 0}
        </span>
      ),
    },
    {
      key: 'active',
      header: 'Status',
      render: (row) => <StatusBadge status={row.active ? 'active' : 'inactive'} />,
    },
    {
      key: 'actions',
      header: '',
      render: (row) => (
        <Button
          size="sm"
          variant="outline"
          onClick={() => handleToggleActive(row.id, !row.active)}
        >
          {row.active ? 'Deactivate' : 'Activate'}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold text-on-surface">Team & Roles</h1>
        <Button onClick={() => setOpen(true)}>Invite member</Button>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs uppercase tracking-wider text-on-surface-variant">Team Members</p>
          <p className="mt-1 font-mono text-2xl font-bold text-on-surface">{users.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs uppercase tracking-wider text-on-surface-variant">Published Posts</p>
          <p className="mt-1 font-mono text-2xl font-bold text-on-surface">{totalPublishedPosts}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs uppercase tracking-wider text-on-surface-variant">Published Blogs</p>
          <p className="mt-1 font-mono text-2xl font-bold text-on-surface">{totalPublishedBlogs}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs uppercase tracking-wider text-on-surface-variant">Total Published</p>
          <p className="mt-1 font-mono text-2xl font-bold text-primary">{totalPublishedAll}</p>
        </Card>
      </div>

      <Card>
        <Table columns={columns} data={users} keyField="id" />
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Invite team member">
        <form onSubmit={handleInvite} className="space-y-4">
          <Input label="Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input label="Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input label="Temporary Password" type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <Select
            label="Role"
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            options={[
              { value: 'creator', label: 'Creator' },
              { value: 'manager', label: 'Manager (Approver)' },
              { value: 'admin', label: 'Admin' },
            ]}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Send invite</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
