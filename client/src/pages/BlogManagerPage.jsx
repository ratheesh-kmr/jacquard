import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Sparkles, CheckCircle2, AlertCircle, Save, Undo2, FileText, Plus, ArrowUpRight, Send } from 'lucide-react';
import { api } from '../lib/api';
import { Card } from '../components/ui/Card';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Button } from '../components/ui/Button';
import { useToast } from '../components/ui/Toast';
import { TipTapEditor } from '../components/blog/TipTapEditor';

export function BlogManagerPage() {
  const { addToast } = useToast();
  const qc = useQueryClient();
  const [brief, setBrief] = useState('');
  const [keyword, setKeyword] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingStatus, setEditingStatus] = useState('draft');
  const [title, setTitle] = useState('');
  const [sections, setSections] = useState([]);
  const [html, setHtml] = useState('');
  const [undoHtml, setUndoHtml] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [aiMeta, setAiMeta] = useState(null);
  const [busy, setBusy] = useState(null);

  async function run(key, fn) {
    if (busy) return;
    setBusy(key);
    try {
      await fn();
    } catch (err) {
      addToast(err.message || 'Action failed', 'error');
    } finally {
      setBusy(null);
    }
  }

  const handleOutline = () =>
    run('outline', async () => {
      if (!brief.trim() && !title.trim()) return addToast('Enter a blog brief or title first', 'error');
      const res = await api.post('/api/ai/blog/outline', { brief: brief || title, title, keyword });
      setTitle(res.data.title);
      setSections(res.data.sections || []);
      setAiMeta({ model: res.model, mock: res.mock, inputTokens: res.inputTokens, outputTokens: res.outputTokens });
      addToast(res.mock ? 'Generated outline (mock mode)' : `Generated outline via ${res.model}`, 'success');
    });

  const handleArticle = () =>
    run('article', async () => {
      if (!title.trim() && !brief.trim()) return addToast('Enter a brief or title first', 'error');
      const res = await api.post('/api/ai/blog/article', { title, brief, sections, keyword });
      setUndoHtml(html);
      if (res.data.title && !title.trim()) setTitle(res.data.title);
      setHtml(res.data.html);
      setMetrics(res.metrics);
      setAiMeta({ model: res.model, mock: res.mock, inputTokens: res.inputTokens, outputTokens: res.outputTokens });
      addToast(
        res.mock ? 'Generated article draft (mock mode)' : `Generated full article via ${res.model} & logged to AI Usage`,
        'success'
      );
    });

  const handleSeoCheck = (withSuggestions = false) =>
    run(withSuggestions ? 'suggest' : 'seo', async () => {
      const res = await api.post('/api/ai/blog/seo-check', { title, html, keyword, withSuggestions });
      setMetrics(res.metrics);
      if (res.suggestions?.length) setSuggestions(res.suggestions);
      addToast('SEO & readability updated', 'success');
    });

  const { data: articlesData, isLoading: articlesLoading, error: articlesError } = useQuery({
    queryKey: ['blog-articles'],
    queryFn: () => api.get('/api/content?type=article'),
    refetchInterval: 30_000,
  });

  const { data: integrationsData } = useQuery({
    queryKey: ['social-accounts'],
    queryFn: () => api.get('/api/social-accounts'),
  });

  const devtoAccount = (integrationsData?.accounts || []).find(
    (a) => a.platform === 'devto' && a.status === 'connected'
  );
  const linkedinAccount = (integrationsData?.accounts || []).find(
    (a) => a.platform === 'linkedin' && a.status === 'connected'
  );
  const articles = articlesData?.items || articlesData?.contents || [];

  function buildBlogTargets(articleTitle, articleHtml) {
    const targets = [];
    if (devtoAccount) {
      targets.push({ accountId: devtoAccount._id, platform: 'devto', text: articleHtml });
    }
    if (linkedinAccount) {
      const plain = String(articleHtml || '')
        .replace(/<\/(h[1-6]|p|li|div|blockquote)>/gi, '\n')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
      const combined = articleTitle ? `${articleTitle}\n\n${plain}` : plain;
      const liText = combined.length > 2850 ? `${combined.slice(0, 2847)}...` : combined;
      targets.push({ accountId: linkedinAccount._id, platform: 'linkedin', text: liText });
    }
    return targets;
  }

  const handleSaveDraft = () =>
    run('save', async () => {
      if (!title.trim() || !html.trim()) return addToast('Title and article body are required', 'error');
      const targets = buildBlogTargets(title, html);
      let savedContent = null;
      if (editingId) {
        const res = await api.patch(`/api/content/${editingId}`, { title, body: html, type: 'article', targets });
        savedContent = res.content;
      } else {
        const res = await api.post('/api/content', { title, body: html, type: 'article', status: 'draft', targets });
        savedContent = res.content;
      }
      if (savedContent?._id) {
        setEditingId(savedContent._id);
        setEditingStatus(savedContent.status || 'draft');
        qc.setQueryData(['blog-articles'], (prev) => {
          const existing = prev?.items || prev?.contents || [];
          const filtered = existing.filter((item) => item._id !== savedContent._id);
          return { ...(prev || {}), items: [savedContent, ...filtered] };
        });
      }
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['blog-articles'] }),
        qc.invalidateQueries({ queryKey: ['content'] }),
      ]);
      addToast(
        editingId
          ? 'Updated blog draft'
          : devtoAccount
          ? 'Saved draft & targeted DEV.to'
          : 'Saved blog article as draft',
        'success'
      );
    });

  const handleSubmitForApproval = (targetArt = null) =>
    run('submit', async () => {
      let id = targetArt?._id || editingId;
      let submittedContent = null;

      if (!targetArt) {
        if (!title.trim() || !html.trim()) {
          return addToast('Title and article body are required before submitting', 'error');
        }
        const targets = buildBlogTargets(title, html);
        if (id) {
          const res = await api.patch(`/api/content/${id}`, { title, body: html, type: 'article', targets });
          id = res.content?._id || id;
        } else {
          const res = await api.post('/api/content', { title, body: html, type: 'article', status: 'draft', targets });
          id = res.content?._id;
        }
      }

      if (!id) return addToast('Save the draft before submitting', 'error');
      const submitRes = await api.post(`/api/content/${id}/submit`, {});
      submittedContent = submitRes.content;

      if (submittedContent?._id) {
        if (!targetArt || editingId === submittedContent._id) {
          setEditingId(submittedContent._id);
          setEditingStatus(submittedContent.status || 'in_review');
        }
        qc.setQueryData(['blog-articles'], (prev) => {
          const existing = prev?.items || prev?.contents || [];
          const filtered = existing.filter((item) => item._id !== submittedContent._id);
          return { ...(prev || {}), items: [submittedContent, ...filtered] };
        });
      }
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['blog-articles'] }),
        qc.invalidateQueries({ queryKey: ['content'] }),
      ]);
      addToast('Blog sent to Approvals queue', 'success');
    });

  const handleLoadDraft = (art) => {
    setEditingId(art._id);
    setEditingStatus(art.status || 'draft');
    setTitle(art.title || '');
    setHtml(art.body || '');
    setUndoHtml(null);
    setMetrics(null);
    setSuggestions([]);
    setAiMeta(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    addToast(`Loaded "${art.title || 'Untitled Article'}" into editor`, 'success');
  };

  const handleNewDraft = () => {
    setEditingId(null);
    setEditingStatus('draft');
    setBrief('');
    setKeyword('');
    setTitle('');
    setSections([]);
    setHtml('');
    setUndoHtml(null);
    setMetrics(null);
    setSuggestions([]);
    setAiMeta(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-headline-lg">Blog Manager</h1>
          <p className="text-body-md text-on-surface-variant">Brief to outline to TipTap article with SEO & readability checks.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {editingId && (
            <Button variant="secondary" onClick={handleNewDraft} disabled={Boolean(busy)}>
              <Plus className="w-4 h-4 mr-1.5" /> New Draft
            </Button>
          )}
          {undoHtml !== null && (
            <Button variant="secondary" onClick={() => { setHtml(undoHtml); setUndoHtml(null); }}>
              <Undo2 className="w-4 h-4 mr-1.5" /> Undo AI
            </Button>
          )}
          <Button variant="secondary" onClick={handleSaveDraft} disabled={Boolean(busy)}>
            <Save className="w-4 h-4 mr-1.5" /> {busy === 'save' ? 'Saving...' : editingId ? 'Update Draft' : 'Save Draft'}
          </Button>
          {editingStatus === 'draft' && (
            <Button onClick={() => handleSubmitForApproval(null)} disabled={Boolean(busy)}>
              <Send className="w-4 h-4 mr-1.5" /> {busy === 'submit' ? 'Sending...' : 'Send to Approvals'}
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              placeholder="Blog brief or topic..."
              className="md:col-span-2 rounded-xl border border-[#E2E1EC] bg-white px-3 py-2 text-sm"
            />
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Target SEO keyword"
              className="rounded-xl border border-[#E2E1EC] bg-white px-3 py-2 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={handleOutline} disabled={Boolean(busy)}>
                <Sparkles className="w-4 h-4 mr-1.5" /> {busy === 'outline' ? 'Outlining...' : 'Generate Outline'}
              </Button>
              <Button onClick={handleArticle} disabled={Boolean(busy)}>
                <FileText className="w-4 h-4 mr-1.5" /> {busy === 'article' ? 'Writing...' : 'Generate Article'}
              </Button>
            </div>
            {aiMeta && (
              <span
                className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                  aiMeta.mock ? 'bg-[#FEF3C7] text-[#D97706]' : 'bg-emerald-soft text-primary'
                }`}
              >
                {aiMeta.mock
                  ? `${aiMeta.model} (Mock)`
                  : `${aiMeta.model} • ${(aiMeta.inputTokens || 0) + (aiMeta.outputTokens || 0)} tokens logged`}
              </span>
            )}
          </div>

          {sections.length > 0 && (
            <div className="space-y-2 p-3 rounded-xl bg-[#F8F7FC] border border-[#E2E1EC]">
              <p className="text-xs font-semibold text-[#5C5C66]">Editable Outline</p>
              {sections.map((s, i) => (
                <input
                  key={i}
                  value={s.heading}
                  onChange={(e) => {
                    const next = [...sections];
                    next[i] = { ...next[i], heading: e.target.value };
                    setSections(next);
                  }}
                  className="w-full rounded-lg border border-[#E2E1EC] bg-white px-2.5 py-1.5 text-xs font-medium"
                />
              ))}
            </div>
          )}

          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Article title..."
            className="w-full rounded-xl border border-[#E2E1EC] bg-white px-3 py-2 font-display text-lg font-semibold"
          />

          <TipTapEditor value={html} onChange={setHtml} />
        </Card>

        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-[#171717]">SEO & Readability</h3>
            <Button size="sm" variant="secondary" onClick={() => handleSeoCheck(false)} disabled={Boolean(busy)}>
              {busy === 'seo' ? 'Checking...' : 'Check'}
            </Button>
          </div>

          {metrics && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="p-3 rounded-xl bg-[#E6F8F1]">
                  <div className="text-xl font-bold text-[#087F5B]">{metrics.seoScore}/100</div>
                  <div className="text-xs text-[#5C5C66]">SEO Score</div>
                </div>
                <div className="p-3 rounded-xl bg-[#F8F7FC] border border-[#E2E1EC]">
                  <div className="text-xl font-bold text-[#171717]">{metrics.readabilityScore}</div>
                  <div className="text-xs text-[#5C5C66]">{metrics.readabilityLabel} ({metrics.wordCount}w)</div>
                </div>
              </div>
              <div className="space-y-1.5">
                {metrics.checks.map((c) => (
                  <div key={c.id} className="flex items-center gap-2 text-xs">
                    {c.passed ? (
                      <CheckCircle2 className="w-4 h-4 text-[#087F5B] shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-[#D97706] shrink-0" />
                    )}
                    <span className={c.passed ? 'text-[#171717]' : 'text-[#5C5C66]'}>{c.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Button variant="secondary" className="w-full" onClick={() => handleSeoCheck(true)} disabled={Boolean(busy)}>
            <Sparkles className="w-4 h-4 mr-1.5" /> {busy === 'suggest' ? 'Thinking...' : 'AI Suggestions'}
          </Button>

          {suggestions.length > 0 && (
            <ul className="space-y-1.5 text-xs text-[#5C5C66] list-disc pl-4">
              {suggestions.map((s, i) => <li key={i}>{s}</li>)}
            </ul>
          )}
        </Card>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-[#171717]">DEV.to & Blog Articles</h2>
          <span className="text-xs text-[#5C5C66]">
            {devtoAccount ? `DEV.to connected (${devtoAccount.name})` : 'DEV.to not connected'}
          </span>
        </div>
        {articlesLoading ? (
          <Card className="p-4 text-sm text-[#5C5C66]">Loading saved articles...</Card>
        ) : articlesError ? (
          <Card className="p-4 text-sm text-error">Could not load saved articles: {articlesError.message}</Card>
        ) : articles.length === 0 ? (
          <Card className="p-4 text-sm text-[#5C5C66]">No articles yet. Generate and save a draft above.</Card>
        ) : (
          articles.map((art) => {
            const isEditing = editingId === art._id;
            return (
              <Card
                key={art._id}
                className={`flex flex-wrap items-center justify-between gap-4 transition-colors ${
                  isEditing ? 'ring-2 ring-primary/40 border-primary/50' : ''
                }`}
              >
                <div className="min-w-0 flex-1">
                  <h3 className="font-medium text-on-surface truncate">{art.title || 'Untitled Article'}</h3>
                  <p className="text-body-sm text-on-surface-variant">
                    {devtoAccount ? 'DEV.to · ' : ''}Updated {new Date(art.updatedAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={art.status} />
                  {art.status === 'draft' && (
                    <Button
                      size="sm"
                      onClick={() => handleSubmitForApproval(art)}
                      disabled={Boolean(busy)}
                    >
                      <Send className="w-3.5 h-3.5 mr-1" /> Send to Approvals
                    </Button>
                  )}
                  <Button size="sm" variant="secondary" onClick={() => handleLoadDraft(art)}>
                    <ArrowUpRight className="w-3.5 h-3.5 mr-1" />
                    {isEditing ? 'Loaded' : 'Bring into Editor'}
                  </Button>
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
