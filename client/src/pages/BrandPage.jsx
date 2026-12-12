import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { LoadingState, ErrorState } from '../components/ui/States';
import { useToast } from '../components/ui/Toast';

const toList = (str) => str.split(',').map((s) => s.trim()).filter(Boolean);
const fromList = (arr = []) => arr.join(', ');

export function BrandPage() {
  const { user } = useAuth();
  const canEdit = user?.role === 'admin' || user?.role === 'manager';
  const { addToast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['brand'],
    queryFn: () => apiFetch('/api/brand'),
  });

  const [form, setForm] = useState({
    brandName: '',
    tone: '',
    targetAudience: '',
    keyProducts: '',
    hashtagsToUse: '',
    hashtagsToAvoid: '',
    bannedWords: '',
    samplePosts: '',
    languages: 'en',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data?.brand) {
      const b = data.brand;
      setForm({
        brandName: b.brandName || '',
        tone: b.tone || '',
        targetAudience: b.targetAudience || '',
        keyProducts: fromList(b.keyProducts),
        hashtagsToUse: fromList(b.hashtagsToUse),
        hashtagsToAvoid: fromList(b.hashtagsToAvoid),
        bannedWords: fromList(b.bannedWords),
        samplePosts: (b.samplePosts || []).join('\n'),
        languages: fromList(b.languages),
      });
    }
  }, [data]);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/api/brand', {
        method: 'PUT',
        body: JSON.stringify({
          brandName: form.brandName,
          tone: form.tone,
          targetAudience: form.targetAudience,
          keyProducts: toList(form.keyProducts),
          hashtagsToUse: toList(form.hashtagsToUse),
          hashtagsToAvoid: toList(form.hashtagsToAvoid),
          bannedWords: toList(form.bannedWords),
          samplePosts: form.samplePosts.split('\n').map((s) => s.trim()).filter(Boolean),
          languages: toList(form.languages),
        }),
      });
      addToast('Brand profile saved');
      queryClient.invalidateQueries({ queryKey: ['brand'] });
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  if (isLoading) return <LoadingState label="Loading brand profile..." />;
  if (error) return <ErrorState message={error.message} onRetry={refetch} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-on-surface">Brand Settings</h1>
        <p className="mt-1 text-sm text-on-surface-variant">
          {canEdit ? 'Configure your brand voice and AI guardrails.' : 'Read-only view for creators.'}
        </p>
      </div>
      <Card>
        <form onSubmit={handleSave} className="grid gap-4 md:grid-cols-2">
          <Input label="Brand Name" disabled={!canEdit} value={form.brandName} onChange={(e) => setForm({ ...form, brandName: e.target.value })} required />
          <Input label="Tone" disabled={!canEdit} value={form.tone} onChange={(e) => setForm({ ...form, tone: e.target.value })} />
          <Input label="Target Audience" disabled={!canEdit} value={form.targetAudience} onChange={(e) => setForm({ ...form, targetAudience: e.target.value })} />
          <Input label="Key Products (comma-separated)" disabled={!canEdit} value={form.keyProducts} onChange={(e) => setForm({ ...form, keyProducts: e.target.value })} />
          <Input label="Hashtags to Use (comma-separated)" disabled={!canEdit} value={form.hashtagsToUse} onChange={(e) => setForm({ ...form, hashtagsToUse: e.target.value })} />
          <Input label="Hashtags to Avoid (comma-separated)" disabled={!canEdit} value={form.hashtagsToAvoid} onChange={(e) => setForm({ ...form, hashtagsToAvoid: e.target.value })} />
          <Input label="Banned Words (comma-separated)" disabled={!canEdit} value={form.bannedWords} onChange={(e) => setForm({ ...form, bannedWords: e.target.value })} />
          <Input label="Languages (comma-separated)" disabled={!canEdit} value={form.languages} onChange={(e) => setForm({ ...form, languages: e.target.value })} />
          <label className="block space-y-1.5 md:col-span-2">
            <span className="block text-xs font-medium text-on-surface-variant">Sample Posts (one per line)</span>
            <textarea
              rows={4}
              disabled={!canEdit}
              value={form.samplePosts}
              onChange={(e) => setForm({ ...form, samplePosts: e.target.value })}
              className="w-full rounded-xl border border-outline-variant bg-white/90 px-3.5 py-2 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-emerald-accent/25"
            />
          </label>
          {canEdit && (
            <div className="md:col-span-2">
              <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save brand profile'}</Button>
            </div>
          )}
        </form>
      </Card>
    </div>
  );
}
