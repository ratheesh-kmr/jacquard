import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Upload, Send, Save, AlertTriangle, Clock } from 'lucide-react';
import { api } from '../lib/api';
import { ALLOWED_IMAGE_TYPES, PLATFORM_LIMITS, validatePlatformPost } from '../lib/limits';
import { useToast } from '../components/ui/Toast';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { StatusBadge } from '../components/ui/StatusBadge';
import { LoadingState } from '../components/ui/States';

export function StudioPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [loading, setLoading] = useState(Boolean(id));
  const [accounts, setAccounts] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [overrides, setOverrides] = useState({});
  const [type, setType] = useState('post');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [media, setMedia] = useState([]);
  const [status, setStatus] = useState('draft');
  const [version, setVersion] = useState(1);
  const [auditLogs, setAuditLogs] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function init() {
      try {
        const accRes = await api.get('/api/social-accounts');
        setAccounts(accRes.accounts || []);
        if (id) {
          const data = await api.get(`/api/content/${id}`);
          const c = data.content;
          setType(c.type);
          setTitle(c.title || '');
          setBody(c.body || '');
          setMedia(c.media || []);
          setStatus(c.status);
          setVersion(c.version);
          setAuditLogs(data.auditLogs || []);
          const targets = data.targets || [];
          setSelectedIds(targets.map((t) => t.accountId?._id || t.accountId));
          const ov = {};
          targets.forEach((t) => {
            const aid = t.accountId?._id || t.accountId;
            if (t.text) ov[aid] = t.text;
          });
          setOverrides(ov);
        }
      } catch (err) {
        addToast(err.message || 'Failed to load studio', 'error');
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [id]);

  const selectedAccounts = useMemo(
    () => accounts.filter((a) => selectedIds.includes(a._id)),
    [accounts, selectedIds]
  );

  const validations = useMemo(() => {
    return selectedAccounts.map((acc) => {
      const text = overrides[acc._id]?.trim() ? overrides[acc._id] : body;
      return { acc, ...validatePlatformPost({ platform: acc.platform, text, media }) };
    });
  }, [selectedAccounts, overrides, body, media]);

  const blockedReasons = validations.flatMap((v) => v.errors);
  const canSubmit = selectedAccounts.length > 0 && blockedReasons.length === 0;

  function toggleAccount(accId) {
    setSelectedIds((prev) =>
      prev.includes(accId) ? prev.filter((x) => x !== accId) : [...prev, accId]
    );
  }

  async function handleImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      addToast(`Unsupported image type: ${file.type}`, 'error');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      addToast('Image exceeds 20MB limit', 'error');
      return;
    }
    const formData = new FormData();
    formData.append('image', file);
    try {
      const csrf = document.cookie.match(/jacquard_csrf=([^;]+)/)?.[1] || '';
      const res = await fetch('/api/content/upload', {
        method: 'POST',
        credentials: 'include',
        headers: { 'x-csrf-token': csrf },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      setMedia((prev) => [...prev, data.media]);
      addToast('Image uploaded', 'success');
    } catch (err) {
      addToast(err.message || 'Upload failed', 'error');
    }
  }

  function buildTargetsPayload() {
    return selectedAccounts.map((acc) => ({
      accountId: acc._id,
      platform: acc.platform,
      text: overrides[acc._id] || '',
    }));
  }

  async function saveDraft() {
    setSaving(true);
    try {
      const payload = { type, title, body, media, targets: buildTargetsPayload() };
      if (id) {
        const res = await api.patch(`/api/content/${id}`, payload);
        setStatus(res.content.status);
        setVersion(res.content.version);
        addToast('Saved changes', 'success');
        return res.content._id;
      } else {
        const res = await api.post('/api/content', payload);
        addToast('Draft created', 'success');
        navigate(`/studio/${res.content._id}`, { replace: true });
        return res.content._id;
      }
    } catch (err) {
      addToast(err.message || 'Save failed', 'error');
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmitForReview() {
    if (!canSubmit) {
      addToast(blockedReasons[0] || 'Select at least one account', 'error');
      return;
    }
    const savedId = await saveDraft();
    if (!savedId) return;
    try {
      const res = await api.post(`/api/content/${savedId}/submit`, {});
      setStatus(res.content.status);
      addToast('Submitted for review', 'success');
    } catch (err) {
      addToast(err.message || 'Submit failed', 'error');
    }
  }

  if (loading) return <LoadingState label="Loading composer..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="font-display text-2xl font-semibold">{id ? 'Edit Content' : 'Composer'}</h1>
          <StatusBadge status={status} />
          <span className="text-xs text-on-surface-variant">v{version}</span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={saveDraft} disabled={saving}>
            <Save className="h-4 w-4" /> Save Draft
          </Button>
          {status === 'draft' && (
            <Button onClick={handleSubmitForReview} disabled={saving || !canSubmit}>
              <Send className="h-4 w-4" /> Submit for Review
            </Button>
          )}
        </div>
      </div>

      {!canSubmit && (
        <Card className="border-amber-300 bg-amber-50/80 text-sm text-amber-900">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="font-medium">Submit blocked:</p>
              {selectedAccounts.length === 0 ? (
                <p>Select at least one social account.</p>
              ) : (
                <ul className="list-disc pl-4">
                  {blockedReasons.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <div className="flex gap-3">
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="rounded-xl border border-outline-variant bg-white px-3 py-2 text-sm"
            >
              <option value="post">Social Post</option>
              <option value="article">Blog Article</option>
            </select>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title (optional for posts)"
              className="flex-1 rounded-xl border border-outline-variant bg-white px-3 py-2 text-sm"
            />
          </div>

          <textarea
            rows={6}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write your base post or article content..."
            className="w-full rounded-xl border border-outline-variant bg-white p-3 text-sm"
          />

          <div className="space-y-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-outline-variant bg-white px-3 py-2 text-sm hover:bg-surface-container">
              <Upload className="h-4 w-4" /> Upload Image
              <input type="file" accept={ALLOWED_IMAGE_TYPES.join(',')} onChange={handleImageUpload} className="hidden" />
            </label>
            {media.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {media.map((m, idx) => (
                  <div key={idx} className="relative h-16 w-16 overflow-hidden rounded-lg border border-outline-variant">
                    <img src={m.url} alt={m.filename} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setMedia((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute right-0.5 top-0.5 rounded bg-black/60 px-1 text-[10px] text-white"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
              Target Accounts
            </p>
            <div className="flex flex-wrap gap-2">
              {accounts.map((acc) => {
                const active = selectedIds.includes(acc._id);
                return (
                  <button
                    key={acc._id}
                    type="button"
                    onClick={() => toggleAccount(acc._id)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'border-primary bg-emerald-soft text-primary'
                        : 'border-outline-variant bg-white text-on-surface-variant'
                    }`}
                  >
                    {PLATFORM_LIMITS[acc.platform]?.label || acc.platform} · {acc.name}
                  </button>
                );
              })}
            </div>
          </div>
        </Card>

        <div className="space-y-4">
          <h2 className="font-display text-lg font-semibold">Live Platform Previews</h2>
          {validations.length === 0 ? (
            <Card className="text-sm text-on-surface-variant">Select an account to preview and customize.</Card>
          ) : (
            validations.map(({ acc, valid, charCount, maxChars, hashtags, maxHashtags, errors }) => (
              <Card key={acc._id} className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">{PLATFORM_LIMITS[acc.platform]?.label} ({acc.handle})</span>
                  <span className={valid ? 'text-primary' : 'font-semibold text-error'}>
                    {charCount}/{maxChars} chars · {hashtags}/{maxHashtags} #
                  </span>
                </div>
                <textarea
                  rows={3}
                  value={overrides[acc._id] ?? ''}
                  onChange={(e) => setOverrides((prev) => ({ ...prev, [acc._id]: e.target.value }))}
                  placeholder={`Override for ${acc.platform} (leave blank to use base text)...`}
                  className="w-full rounded-xl border border-outline-variant bg-surface-container-low p-2.5 text-xs"
                />
                {!valid && <p className="text-xs text-error">{errors.join(' · ')}</p>}
              </Card>
            ))
          )}

          {auditLogs.length > 0 && (
            <Card className="space-y-2">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
                <Clock className="h-3.5 w-3.5" /> History Timeline
              </h3>
              <div className="space-y-2">
                {auditLogs.map((log) => (
                  <div key={log._id} className="border-l-2 border-primary/40 pl-3 text-xs">
                    <p className="font-medium text-on-surface">
                      {log.action.replace(/_/g, ' ')} · {log.actorName} ({log.actorRole})
                    </p>
                    {log.comment && <p className="text-on-surface-variant">"{log.comment}"</p>}
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
