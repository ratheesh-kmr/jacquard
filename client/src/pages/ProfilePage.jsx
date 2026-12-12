import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { useToast } from '../components/ui/Toast';

export function ProfilePage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const queryClient = useQueryClient();
  const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

  const [name, setName] = useState(user?.name || '');
  const [timezone, setTimezone] = useState(
    user?.timezone && user.timezone !== 'UTC' ? user.timezone : browserTz
  );
  const [saving, setSaving] = useState(false);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({ name, timezone }),
      });
      queryClient.setQueryData(['auth', 'me'], { user: res.user });
      addToast('Profile updated');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold text-on-surface">Profile & Time Zone</h1>
      <Card className="max-w-lg">
        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input
            label="IANA Time Zone"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            placeholder={browserTz}
            required
          />
          <p className="text-xs text-muted-slate">
            Detected browser time zone: <span className="font-mono">{browserTz}</span>
          </p>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save profile'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
