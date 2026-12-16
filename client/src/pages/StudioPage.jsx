import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Bold,
  Clock,
  Copy,
  Globe,
  Heart,
  Image as ImageIcon,
  Italic,
  Languages,
  Link2,
  List,
  MessageCircle,
  MoreHorizontal,
  RefreshCw,
  Repeat2,
  Save,
  Send,
  Share2,
  Sparkles,
  ThumbsUp,
  Upload,
  Wand2,
  Bookmark,
  BarChart2,
  BadgeCheck,
  Instagram,
  Linkedin,
  Facebook,
  Twitter,
  FileText,
} from 'lucide-react';
import { api, apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { getWorkspaceHome } from '../../../shared/permissions';
import { ALLOWED_IMAGE_TYPES, PLATFORM_LIMITS, validatePlatformPost } from '../lib/limits';
import { useToast } from '../components/ui/Toast';
import { StatusBadge } from '../components/ui/StatusBadge';
import { LoadingState } from '../components/ui/States';

const PREVIEW_TABS = [
  { id: 'instagram', label: 'Instagram', limit: 2200 },
  { id: 'linkedin', label: 'LinkedIn', limit: 3000 },
  { id: 'facebook', label: 'Facebook', limit: 63206 },
  { id: 'x', label: 'X', limit: 280 },
];

const RECOMMENDED_HASHTAGS = ['#MinimalAudio', '#StudioSetup', '#SpatialSound'];

function PlatformIcon({ platform, className = 'h-4 w-4' }) {
  switch (platform) {
    case 'instagram':
      return <Instagram className={className} />;
    case 'linkedin':
      return <Linkedin className={className} />;
    case 'facebook':
      return <Facebook className={className} />;
    case 'x':
      return <Twitter className={className} />;
    case 'wordpress':
    case 'devto':
      return <FileText className={className} />;
    default:
      return <Globe className={className} />;
  }
}

export function StudioPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { user } = useAuth();
  const workspaceHome = getWorkspaceHome(user?.role);

  const [loading, setLoading] = useState(Boolean(id));
  const [myPosts, setMyPosts] = useState([]);
  const [postsLoading, setPostsLoading] = useState(true);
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
  const [showBlocked, setShowBlocked] = useState(false);

  // Studio brief & preview state
  const [brief, setBrief] = useState(
    'Announce our Winter Audio Series launch with 18-hour battery life and spatial sound.'
  );
  const [campaign, setCampaign] = useState('Winter Hardware Launch');
  const [language, setLanguage] = useState('English (US)');
  const [audience, setAudience] = useState('Design-conscious remote professionals');
  const [tone, setTone] = useState('Calm, editorial & modern');
  const [activePlat, setActivePlat] = useState('instagram');
  const [aiLoading, setAiLoading] = useState(false);
  const [recommendedHashtags, setRecommendedHashtags] = useState(RECOMMENDED_HASHTAGS);
  const [alternatives, setAlternatives] = useState([]);

  async function loadMyPosts() {
    setPostsLoading(true);
    try {
      const res = await api.get('/api/content?type=post');
      setMyPosts(res.items || res.contents || []);
    } catch {
      // ignore list errors
    } finally {
      setPostsLoading(false);
    }
  }

  useEffect(() => {
    loadMyPosts();
  }, []);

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
    setSelectedIds((prev) => (prev.includes(accId) ? [] : [accId]));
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
      const data = await apiFetch('/api/content/upload', {
        method: 'POST',
        body: formData,
      });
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
        loadMyPosts();
        return res.content._id;
      } else {
        const res = await api.post('/api/content', payload);
        addToast('Draft created', 'success');
        loadMyPosts();
        navigate(`${workspaceHome}/studio/${res.content._id}`, { replace: true });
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
      setShowBlocked(true);
      addToast(blockedReasons[0] || 'Select at least one account', 'error');
      return;
    }
    setShowBlocked(false);
    const savedId = await saveDraft();
    if (!savedId) return;
    try {
      const res = await api.post(`/api/content/${savedId}/submit`, {});
      setStatus(res.content.status);
      loadMyPosts();
      addToast('Submitted for review', 'success');
    } catch (err) {
      addToast(err.message || 'Submit failed', 'error');
    }
  }

  async function handleAiGenerate() {
    if (!brief.trim()) {
      addToast('Enter a prompt & key message first', 'error');
      return;
    }
    setAiLoading(true);
    try {
      const platforms =
        selectedAccounts.length > 0
          ? [...new Set(selectedAccounts.map((a) => a.platform))]
          : ['instagram', 'linkedin', 'facebook', 'x'];
      const res = await api.post('/api/ai/generate-social', { brief, platforms, tone });
      const posts = res.data?.posts || {};
      const firstPlat = platforms.find((p) => posts[p]) || Object.keys(posts)[0];
      if (firstPlat && posts[firstPlat]) {
        setBody(posts[firstPlat].text || '');
        if (Array.isArray(posts[firstPlat].hashtags) && posts[firstPlat].hashtags.length > 0) {
          setRecommendedHashtags(posts[firstPlat].hashtags);
        }
      }
      if (selectedAccounts.length > 0) {
        const nextOv = { ...overrides };
        for (const acc of selectedAccounts) {
          if (posts[acc.platform]?.text) {
            nextOv[acc._id] = posts[acc.platform].text;
          }
        }
        setOverrides(nextOv);
      }
      setAlternatives([]);
      addToast('Generated original content with Gemini', 'success');
    } catch (err) {
      addToast(err.message || 'AI generation failed', 'error');
    } finally {
      setAiLoading(false);
    }
  }

  async function handleRefine(action) {
    if (action === 'image') {
      setAiLoading(true);
      try {
        const res = await api.post('/api/ai/image', { prompt: brief || body });
        if (res.media) {
          setMedia((prev) => [...prev, res.media]);
          addToast('Image generated', 'success');
        } else {
          addToast(res.message || 'Image generation not configured', 'info');
        }
      } catch (err) {
        addToast(err.message || 'Image generation failed', 'error');
      } finally {
        setAiLoading(false);
      }
      return;
    }

    if (!body.trim()) {
      await handleAiGenerate();
      return;
    }

    setAiLoading(true);
    try {
      const res = await api.post('/api/ai/transform', {
        action,
        text: body,
        platform: activePlat,
        targetLanguage: language,
      });
      if (action === 'alternatives' && Array.isArray(res.data?.alternatives)) {
        setAlternatives(res.data.alternatives);
        addToast('Generated alternative versions', 'success');
      } else if (res.data?.text) {
        setBody(res.data.text);
        addToast('Updated copy with Gemini', 'success');
      }
    } catch (err) {
      addToast(err.message || 'AI refinement failed', 'error');
    } finally {
      setAiLoading(false);
    }
  }

  function appendHashtag(tag) {
    setBody((prev) => (prev.includes(tag) ? prev : `${prev.trimEnd()} ${tag}`.trim()));
  }

  const availableTabs = useMemo(() => {
    const seen = new Set();
    const tabs = [];
    for (const acc of selectedAccounts) {
      if (!seen.has(acc.platform)) {
        seen.add(acc.platform);
        const meta = PREVIEW_TABS.find((t) => t.id === acc.platform);
        tabs.push(
          meta || {
            id: acc.platform,
            label: PLATFORM_LIMITS[acc.platform]?.label || acc.platform,
            limit: PLATFORM_LIMITS[acc.platform]?.maxChars || 5000,
          }
        );
      }
    }
    return tabs;
  }, [selectedAccounts]);

  useEffect(() => {
    if (availableTabs.length > 0 && !availableTabs.some((t) => t.id === activePlat)) {
      setActivePlat(availableTabs[0].id);
    }
  }, [availableTabs, activePlat]);

  const activePlatMeta =
    availableTabs.find((t) => t.id === activePlat) ||
    PREVIEW_TABS.find((t) => t.id === activePlat) ||
    PREVIEW_TABS[0];
  const activeValidation = validations.find((v) => v.acc.platform === activePlat);
  const previewText =
    (activeValidation && overrides[activeValidation.acc._id]?.trim()
      ? overrides[activeValidation.acc._id]
      : body) || 'Your post preview will appear here as you write...';
  const previewImage = media[0]?.url || null;
  const charCount = previewText === 'Your post preview will appear here as you write...' ? 0 : previewText.length;

  if (loading) return <LoadingState label="Loading AI Content Studio..." />;

  return (
    <div className="flex flex-col gap-6">
      {/* Studio Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-on-surface">
              AI Content Studio
            </h1>
            <StatusBadge status={status} />
            <span className="text-xs font-medium text-on-surface-variant">v{version}</span>
          </div>
          <p className="mt-1 text-sm text-on-surface-variant">
            Brief, generate, refine, and preview channel-native posts in one workspace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={saveDraft}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container-lowest px-4 py-2.5 text-sm font-medium text-on-surface transition-colors hover:bg-surface-container-low disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>Save as draft</span>
          </button>
          {status === 'draft' && (
            <button
              type="button"
              onClick={handleSubmitForReview}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-on-primary shadow-sm transition-colors hover:bg-on-primary-container disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              <span>Submit for approval</span>
            </button>
          )}
        </div>
      </div>

      {/* Blocked Warning Banner */}
      {showBlocked && !canSubmit && (
        <div className="rounded-xl border border-amber-300 bg-amber-50/90 px-4 py-3 text-sm text-amber-900">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="font-medium">Submit blocked:</p>
              {selectedAccounts.length === 0 ? (
                <p>Select at least one social account in Content Brief.</p>
              ) : (
                <ul className="list-disc pl-4">
                  {blockedReasons.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3-Pane Content Studio Workspace */}
      <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* LEFT PANE: Brief & Configuration */}
        <aside className="flex flex-col gap-4 rounded-xl border border-outline-variant bg-surface-container-lowest/85 p-6 shadow-sm backdrop-blur-xl lg:col-span-3">
          <h2 className="font-display text-lg font-medium text-on-surface">Content Brief</h2>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-on-surface">Prompt &amp; key message</span>
            <textarea
              rows={3}
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              className="rounded-xl border border-outline-variant bg-surface-container-low p-3 text-xs text-on-surface outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-on-surface">Campaign</span>
            <select
              value={campaign}
              onChange={(e) => setCampaign(e.target.value)}
              className="rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
            >
              <option>Winter Hardware Launch</option>
              <option>Q4 Brand Awareness</option>
              <option>Customer Spotlight</option>
            </select>
          </label>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-on-surface">Content type</span>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="rounded-xl border border-outline-variant bg-surface-container-low px-2.5 py-2 text-xs text-on-surface outline-none focus:border-primary"
              >
                <option value="post">Social Post</option>
                <option value="article">Blog Article</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-on-surface">Language</span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="rounded-xl border border-outline-variant bg-surface-container-low px-2.5 py-2 text-xs text-on-surface outline-none focus:border-primary"
              >
                <option>English (US)</option>
                <option>Spanish</option>
                <option>German</option>
                <option>French</option>
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-on-surface">Target audience</span>
            <input
              type="text"
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              className="rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-on-surface">Brand tone</span>
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className="rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
            >
              <option>Calm, editorial &amp; modern</option>
              <option>Bold &amp; direct</option>
              <option>Warm &amp; conversational</option>
            </select>
          </label>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-on-surface">Social platforms</span>
            <div className="flex flex-wrap gap-2">
              {accounts.map((acc) => {
                const active = selectedIds.includes(acc._id);
                return (
                  <button
                    key={acc._id}
                    type="button"
                    onClick={() => toggleAccount(acc._id)}
                    title={`${PLATFORM_LIMITS[acc.platform]?.label || acc.platform} · ${acc.name}`}
                    aria-label={`${PLATFORM_LIMITS[acc.platform]?.label || acc.platform} · ${acc.name}`}
                    className={`inline-flex items-center justify-center rounded-full p-2.5 transition-colors ${
                      active
                        ? 'bg-secondary-container text-on-secondary-container ring-1 ring-primary/30'
                        : 'border border-outline-variant bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    <PlatformIcon platform={acc.platform} className="h-4 w-4" />
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={handleAiGenerate}
            disabled={aiLoading}
            className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3 text-sm font-medium text-on-primary shadow-sm transition-colors hover:bg-on-primary-container disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            <span>{aiLoading ? 'Generating...' : 'AI Generate'}</span>
          </button>
        </aside>

        {/* CENTER PANE: Rich Text Editor + SEO & Readability */}
        <section className="flex flex-col gap-4 rounded-xl border border-outline-variant bg-surface-container-lowest/90 p-6 shadow-sm backdrop-blur-xl lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant/60 pb-3">
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Bold"
                onClick={() => setBody((prev) => `${prev}**bold**`)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-low"
              >
                <Bold className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Italic"
                onClick={() => setBody((prev) => `${prev}_italic_`)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-low"
              >
                <Italic className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Link"
                onClick={() => setBody((prev) => `${prev} https://`)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-low"
              >
                <Link2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="List"
                onClick={() => setBody((prev) => `${prev}\n• `)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-low"
              >
                <List className="h-4 w-4" />
              </button>
            </div>
            <div className="flex items-center gap-2">
              {(() => {
                const text = (body || '').trim();
                if (!text) {
                  return (
                    <span className="rounded-full bg-secondary-container px-2.5 py-1 text-xs font-medium tabular-nums text-on-secondary-container">
                      Readability: --/100
                    </span>
                  );
                }
                const words = text.split(/\s+/).filter(Boolean);
                const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0).length || 1;
                const syllables = words.reduce((acc, w) => {
                  const clean = w.toLowerCase().replace(/[^a-z]/g, '');
                  if (!clean) return acc;
                  const matches = clean.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').match(/[aeiouy]{1,2}/g);
                  return acc + (matches ? matches.length : 1);
                }, 0);
                const score = Math.round(
                  Math.max(0, Math.min(100, 206.835 - 1.015 * (words.length / sentences) - 84.6 * (syllables / Math.max(1, words.length))))
                );
                return (
                  <span className="rounded-full bg-secondary-container px-2.5 py-1 text-xs font-medium tabular-nums text-on-secondary-container">
                    Readability: {score}/100
                  </span>
                );
              })()}
            </div>
          </div>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title (optional for social posts, required for articles)"
            className="w-full rounded-lg border border-outline-variant/70 bg-surface-container-low/60 px-3.5 py-2 text-sm text-on-surface outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />

          <textarea
            rows={7}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write your base post or article content, or click AI Generate..."
            className="w-full rounded-lg border border-outline-variant/70 bg-surface-container-low/60 p-4 text-sm leading-relaxed text-on-surface outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />

          {/* Media Upload & Thumbnails */}
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-outline-variant bg-surface-container-low px-3.5 py-1.5 text-xs font-medium text-on-surface hover:bg-surface-container">
              <Upload className="h-3.5 w-3.5 text-primary" />
              <span>Upload Image</span>
              <input
                type="file"
                accept={ALLOWED_IMAGE_TYPES.join(',')}
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
            {media.map((m, idx) => (
              <div
                key={idx}
                className="relative h-12 w-12 overflow-hidden rounded-lg border border-outline-variant"
              >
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

          {/* AI Refinement Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={aiLoading}
              onClick={() => handleRefine('regenerate')}
              className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-low px-3 py-1.5 text-xs font-medium text-on-surface transition-colors hover:bg-surface-container disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5 text-primary" />
              <span>Regenerate</span>
            </button>
            <button
              type="button"
              disabled={aiLoading}
              onClick={() => handleRefine('improve_clarity')}
              className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-low px-3 py-1.5 text-xs font-medium text-on-surface transition-colors hover:bg-surface-container disabled:opacity-50"
            >
              <Wand2 className="h-3.5 w-3.5 text-primary" />
              <span>Improve clarity</span>
            </button>
            <button
              type="button"
              disabled={aiLoading}
              onClick={() => handleRefine('image')}
              className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-low px-3 py-1.5 text-xs font-medium text-on-surface transition-colors hover:bg-surface-container disabled:opacity-50"
            >
              <ImageIcon className="h-3.5 w-3.5 text-primary" />
              <span>Generate image</span>
            </button>
            <button
              type="button"
              disabled={aiLoading}
              onClick={() => handleRefine('alternatives')}
              className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-low px-3 py-1.5 text-xs font-medium text-on-surface transition-colors hover:bg-surface-container disabled:opacity-50"
            >
              <Copy className="h-3.5 w-3.5 text-primary" />
              <span>Alternative versions</span>
            </button>
            <button
              type="button"
              disabled={aiLoading}
              onClick={() => handleRefine('translate')}
              className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-low px-3 py-1.5 text-xs font-medium text-on-surface transition-colors hover:bg-surface-container disabled:opacity-50"
            >
              <Languages className="h-3.5 w-3.5 text-primary" />
              <span>Translate</span>
            </button>
          </div>

          {alternatives.length > 0 && (
            <div className="space-y-1.5 rounded-lg border border-outline-variant bg-surface-container-low p-3">
              <p className="text-xs font-medium text-on-surface">Alternative versions (click to use)</p>
              <div className="space-y-1.5">
                {alternatives.map((alt, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setBody(alt)}
                    className="block w-full rounded-lg border border-outline-variant/60 bg-surface-container-lowest p-2 text-left text-xs text-on-surface hover:border-primary"
                  >
                    {alt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Hashtags & SEO Suggestions */}
          <div className="grid grid-cols-1 gap-4 border-t border-outline-variant/60 pt-3 sm:grid-cols-2">
            <div className="rounded-lg bg-surface-container-low p-3">
              <p className="mb-2 text-xs font-medium text-on-surface">Recommended hashtags</p>
              <div className="flex flex-wrap gap-1.5">
                {recommendedHashtags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => appendHashtag(tag)}
                    className="rounded-full border border-outline-variant bg-surface-container-lowest px-2.5 py-0.5 text-xs font-medium text-primary hover:bg-emerald-soft"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
            <div className="rounded-lg bg-surface-container-low p-3">
              <p className="mb-1 text-xs font-medium text-on-surface">SEO &amp; Hook score</p>
              <p className="text-xs text-on-surface-variant">
                Strong opening hook. Add &quot;wireless speaker&quot; for +12% search discovery.
              </p>
            </div>
          </div>
        </section>

        {/* RIGHT PANE: Live Platform Previews */}
        <aside className="flex flex-col gap-4 rounded-xl border border-outline-variant bg-surface-container-lowest/85 p-6 shadow-sm backdrop-blur-xl lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-medium text-on-surface">Live Previews</h2>
            <span className="font-mono text-xs tabular-nums text-on-surface-variant">
              {charCount.toLocaleString()} / {activePlatMeta.limit.toLocaleString()}
            </span>
          </div>

          {/* Dynamic Platform Tabs */}
          {availableTabs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low/60 p-6 text-center text-xs text-on-surface-variant">
              Select one or more social platforms under <span className="font-medium text-on-surface">Content Brief</span> to see live channel previews.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap gap-1 rounded-full bg-surface-container-low p-1">
                {availableTabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActivePlat(tab.id)}
                    className={`flex-1 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                      activePlat === tab.id
                        ? 'bg-surface-container-lowest text-on-surface shadow-sm'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

          {/* Instagram Mock */}
          {activePlat === 'instagram' && (
            <div className="flex flex-col overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest">
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
                    JQ
                  </div>
                  <div>
                    <p className="text-xs font-medium leading-tight text-on-surface">
                      {activeValidation?.acc.handle || 'jacquard.studio'}
                    </p>
                    <p className="text-[11px] leading-tight text-on-surface-variant">Studio Collection</p>
                  </div>
                </div>
                <MoreHorizontal className="h-4 w-4 text-on-surface-variant" />
              </div>

              {previewImage ? (
                <img src={previewImage} alt="Preview" className="h-52 w-full object-cover" />
              ) : (
                <div className="flex h-44 w-full items-center justify-center bg-surface-container-low text-xs text-on-surface-variant">
                  Upload an image to preview Instagram media
                </div>
              )}

              <div className="flex items-center justify-between px-3.5 pb-1.5 pt-2.5 text-on-surface">
                <div className="flex items-center gap-3.5">
                  <Heart className="h-5 w-5" />
                  <MessageCircle className="h-5 w-5" />
                  <Send className="h-5 w-5" />
                </div>
                <Bookmark className="h-5 w-5" />
              </div>

              <div className="flex flex-col gap-1 px-3.5 pb-3.5">
                <p className="text-xs font-medium tabular-nums text-on-surface">1,248 likes</p>
                <p className="whitespace-pre-line text-xs text-on-surface">
                  <span className="mr-1.5 font-medium">
                    {activeValidation?.acc.handle || 'jacquard.studio'}
                  </span>
                  {previewText}
                </p>
                <p className="text-[11px] text-on-surface-variant">View all 42 comments • Just now</p>
              </div>
            </div>
          )}

          {/* LinkedIn Mock */}
          {activePlat === 'linkedin' && (
            <div className="flex flex-col overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest">
              <div className="flex items-start justify-between px-3.5 pb-2 pt-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/15 text-xs font-semibold text-primary">
                    JQ
                  </div>
                  <div>
                    <p className="text-sm font-medium leading-tight text-on-surface">
                      {activeValidation?.acc.name || 'Jacquard.Ai'}
                    </p>
                    <p className="text-[11px] leading-tight text-on-surface-variant">14,820 followers</p>
                    <p className="inline-flex items-center gap-1 text-[11px] leading-tight text-on-surface-variant">
                      <span>Just now</span>•<Globe className="h-3 w-3" />
                    </p>
                  </div>
                </div>
                <span className="text-xs font-medium text-primary">+ Follow</span>
              </div>

              <div className="px-3.5 pb-2.5">
                <p className="whitespace-pre-line text-xs text-on-surface">{previewText}</p>
              </div>

              {previewImage && (
                <div className="border-y border-outline-variant/70 bg-surface-container-low">
                  <img src={previewImage} alt="Preview" className="h-44 w-full object-cover" />
                </div>
              )}

              <div className="flex items-center justify-between border-b border-outline-variant/60 px-3.5 py-2 text-[11px] text-on-surface-variant">
                <span>184 reactions</span>
                <span>19 comments • 12 reposts</span>
              </div>
              <div className="grid grid-cols-4 px-2 py-2 text-xs text-on-surface-variant">
                <div className="flex items-center justify-center gap-1">
                  <ThumbsUp className="h-3.5 w-3.5" />
                  <span>Like</span>
                </div>
                <div className="flex items-center justify-center gap-1">
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Comment</span>
                </div>
                <div className="flex items-center justify-center gap-1">
                  <Repeat2 className="h-3.5 w-3.5" />
                  <span>Repost</span>
                </div>
                <div className="flex items-center justify-center gap-1">
                  <Send className="h-3.5 w-3.5" />
                  <span>Send</span>
                </div>
              </div>
            </div>
          )}

          {/* Facebook Mock */}
          {activePlat === 'facebook' && (
            <div className="flex flex-col overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest">
              <div className="flex items-center justify-between px-3.5 pb-2 pt-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
                    JQ
                  </div>
                  <div>
                    <p className="text-sm font-medium leading-tight text-on-surface">
                      {activeValidation?.acc.name || 'Jacquard Page'}
                    </p>
                    <p className="inline-flex items-center gap-1 text-[11px] leading-tight text-on-surface-variant">
                      <span>Just now</span>•<Globe className="h-3 w-3" />
                    </p>
                  </div>
                </div>
                <MoreHorizontal className="h-4 w-4 text-on-surface-variant" />
              </div>

              <div className="px-3.5 pb-2.5">
                <p className="whitespace-pre-line text-xs text-on-surface">{previewText}</p>
              </div>

              {previewImage && <img src={previewImage} alt="Preview" className="h-44 w-full object-cover" />}

              <div className="flex items-center justify-between border-b border-outline-variant/60 px-3.5 py-2 text-[11px] text-on-surface-variant">
                <span>312 reactions</span>
                <span>24 comments • 18 shares</span>
              </div>
              <div className="grid grid-cols-3 px-2 py-2 text-xs text-on-surface-variant">
                <div className="flex items-center justify-center gap-1.5">
                  <ThumbsUp className="h-3.5 w-3.5" />
                  <span>Like</span>
                </div>
                <div className="flex items-center justify-center gap-1.5">
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Comment</span>
                </div>
                <div className="flex items-center justify-center gap-1.5">
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Share</span>
                </div>
              </div>
            </div>
          )}

          {/* X (Twitter) Mock */}
          {activePlat === 'x' && (
            <div className="flex gap-2.5 rounded-xl border border-outline-variant bg-surface-container-lowest p-3.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
                JQ
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex items-center justify-between gap-1">
                  <div className="flex min-w-0 items-center gap-1">
                    <span className="truncate text-sm font-medium text-on-surface">
                      {activeValidation?.acc.name || 'Jacquard Official'}
                    </span>
                    <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-primary" />
                    <span className="truncate text-xs text-on-surface-variant">
                      {activeValidation?.acc.handle || '@jacquard_ai'} · now
                    </span>
                  </div>
                  <MoreHorizontal className="h-4 w-4 text-on-surface-variant" />
                </div>

                <p className="whitespace-pre-line text-xs text-on-surface">
                  {previewText.length > 280 ? `${previewText.slice(0, 277)}...` : previewText}
                </p>

                {previewImage && (
                  <img
                    src={previewImage}
                    alt="Preview"
                    className="h-44 w-full rounded-xl border border-outline-variant/60 object-cover"
                  />
                )}

                <div className="flex items-center justify-between pt-1 text-xs text-on-surface-variant">
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <MessageCircle className="h-3.5 w-3.5" />
                    14
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Repeat2 className="h-3.5 w-3.5" />
                    38
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Heart className="h-3.5 w-3.5" />
                    219
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <BarChart2 className="h-3.5 w-3.5" />
                    4.2K
                  </span>
                  <Share2 className="h-3.5 w-3.5" />
                </div>
              </div>
            </div>
          )}

          {/* Fallback mock for other platforms (e.g. WordPress) */}
          {activePlat !== 'instagram' &&
            activePlat !== 'linkedin' &&
            activePlat !== 'facebook' &&
            activePlat !== 'x' && (
              <div className="flex flex-col gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-on-surface">
                    {activeValidation?.acc.name || activePlatMeta.label}
                  </span>
                  <span className="rounded-full bg-surface-container-low px-2.5 py-0.5 text-[11px] text-on-surface-variant">
                    {activePlatMeta.label}
                  </span>
                </div>
                {title && <h3 className="font-display text-base font-semibold text-on-surface">{title}</h3>}
                {previewImage && (
                  <img src={previewImage} alt="Preview" className="h-44 w-full rounded-lg object-cover" />
                )}
                <p className="whitespace-pre-line text-xs leading-relaxed text-on-surface">
                  {previewText}
                </p>
              </div>
            )}

            </>
          )}

          {/* Per-platform Override & Validation */}
          {activeValidation && (
            <div className="flex flex-col gap-1.5 border-t border-outline-variant/60 pt-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-on-surface">
                  Override for {PLATFORM_LIMITS[activePlat]?.label || activePlat}
                </span>
                <span className={activeValidation.valid ? 'text-primary' : 'font-semibold text-error'}>
                  {activeValidation.charCount}/{activeValidation.maxChars} chars ·{' '}
                  {activeValidation.hashtags}/{activeValidation.maxHashtags} #
                </span>
              </div>
              <textarea
                rows={2}
                value={overrides[activeValidation.acc._id] ?? ''}
                onChange={(e) =>
                  setOverrides((prev) => ({ ...prev, [activeValidation.acc._id]: e.target.value }))
                }
                placeholder={`Optional override for ${activePlat} (leave blank to use base text)...`}
                className="w-full rounded-xl border border-outline-variant bg-surface-container-low p-2.5 text-xs text-on-surface outline-none focus:border-primary"
              />
              {!activeValidation.valid && (
                <p className="text-xs text-error">{activeValidation.errors.join(' · ')}</p>
              )}
            </div>
          )}

          {/* History Timeline */}
          {auditLogs.length > 0 && (
            <div className="space-y-2 border-t border-outline-variant/60 pt-3">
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
            </div>
          )}
        </aside>
      </section>

      {/* Creator Approval Status Section */}
      <section className="glass-panel rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-on-surface">
              Content Approval Status
            </h2>
            <p className="text-xs text-on-surface-variant">
              Track your AI Content Studio posts across draft, pending review, approved, and published stages.
            </p>
          </div>
          <button
            type="button"
            onClick={loadMyPosts}
            className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-lowest px-3 py-1.5 text-xs font-medium text-on-surface hover:bg-surface-container"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${postsLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { key: 'draft', label: 'Draft' },
            { key: 'in_review', label: 'In Review' },
            { key: 'approved', label: 'Approved' },
            { key: 'scheduled', label: 'Scheduled' },
            { key: 'published', label: 'Published' },
            { key: 'failed', label: 'Failed' },
          ].map((s) => {
            const count = myPosts.filter((p) => p.status === s.key).length;
            return (
              <div
                key={s.key}
                className="rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2.5 text-center"
              >
                <p className="text-[11px] font-medium uppercase tracking-wide text-on-surface-variant">
                  {s.label}
                </p>
                <p className="mt-0.5 font-mono text-lg font-bold text-on-surface">{count}</p>
              </div>
            );
          })}
        </div>

        {postsLoading && myPosts.length === 0 ? (
          <p className="py-4 text-center text-xs text-on-surface-variant">Loading your studio posts...</p>
        ) : myPosts.length === 0 ? (
          <p className="py-4 text-center text-xs text-on-surface-variant">
            No AI Content Studio posts yet. Save a draft or submit a post for review to track its approval status here.
          </p>
        ) : (
          <div className="divide-y divide-outline-variant/60">
            {myPosts.map((post) => {
              const displayTitle =
                post.title?.trim() ||
                (post.body ? post.body.replace(/\s+/g, ' ').slice(0, 72) : 'Untitled Post');
              const approvalNote =
                post.status === 'in_review'
                  ? 'Pending manager approval'
                  : post.status === 'approved'
                  ? 'Approved — ready to schedule or publish'
                  : post.status === 'scheduled'
                  ? 'Approved & scheduled for publishing'
                  : post.status === 'published'
                  ? 'Published to connected platform(s)'
                  : post.status === 'failed'
                  ? 'Publishing failed — check target details'
                  : 'Draft — not yet submitted for review';

              return (
                <div
                  key={post._id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-on-surface">{displayTitle}</p>
                    <p className="mt-0.5 text-xs text-on-surface-variant">
                      {approvalNote} · Updated {new Date(post.updatedAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <StatusBadge status={post.status} />
                    <button
                      type="button"
                      onClick={() => navigate(`${workspaceHome}/studio/${post._id}`)}
                      className="rounded-full border border-outline-variant bg-surface-container-lowest px-3 py-1 text-xs font-medium text-on-surface hover:bg-surface-container"
                    >
                      Open
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
