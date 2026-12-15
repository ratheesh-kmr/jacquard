import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Sparkles, CheckCircle2, AlertCircle, Save, Undo2, FileText } from 'lucide-react';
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
  const [title, setTitle] = useState('');
  const [sections, setSections] = useState([]);
  const [html, setHtml] = useState('');
  const [undoHtml, setUndoHtml] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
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
      if (!brief.trim()) return addToast('Enter a blog brief first', 'error');
      const res = await api.post('/api/ai/blog/outline', { brief: brief || title, title, keyword });
      setTitle(res.data.title);
      setSections(res.data.sections || []);
      addToast('Generated editable outline', 'success');
    });

  const handleArticle = () =>
    run('article', async () => {
      if (!title.trim()) return addToast('Generate or enter a title first', 'error');
      const res = await api.post('/api/ai/blog/article', { title, sections, keyword });
      setUndoHtml(html);
      setHtml(res.data.html);
      setMetrics(res.metrics);
      addToast('Generated article draft', 'success');
    });

  const handleSeoCheck = (withSuggestions = false) =>
    run(withSuggestions ? 'suggest' : 'seo', async () => {
      const res = await api.post('/api/ai/blog/seo-check', { title, html, keyword, withSuggestions });
      setMetrics(res.metrics);
      if (res.suggestions?.length) setSuggestions(res.suggestions);
      addToast('SEO & readability updated', 'success');
    });

  const { data: articlesData } = useQuery({
    queryKey: ['blog-articles'],
    queryFn: () => api.get('/api/content?type=article'),
    refetchInterval: 30_000,
  });

  const { data: integrationsData } = useQuery({
    queryKey: ['integrations'],
    queryFn: () => api.get('/api/integrations'),
  });

  const devtoAccount = (integrationsData?.accounts || []).find(
    (a) => a.platform === 'devto' && a.status === 'connected'
  );
  const articles = articlesData?.items || articlesData?.contents || [];

  const handleSaveDraft = () =>
    run('save', async () => {
      if (!title.trim() || !html.trim()) return addToast('Title and article body are required', 'error');
      const targets = devtoAccount
        ? [{ accountId: devtoAccount._id, platform: 'devto', text: html }]
        : [];
      await api.post('/api/content', { title, body: html, type: 'article', status: 'draft', targets });
      qc.invalidateQueries({ queryKey: ['blog-articles'] });
      addToast(devtoAccount ? 'Saved draft & targeted DEV.to' : 'Saved blog article as draft', 'success');
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-headline-lg">Blog Manager</h1>
          <p className="text-body-md text-on-surface-variant">Brief to outline to TipTap article with SEO & readability checks.</p>
        </div>
        <div className="flex gap-2">
          {undoHtml !== null && (
            <Button variant="secondary" onClick={() => { setHtml(undoHtml); setUndoHtml(null); }}>
              <Undo2 className="w-4 h-4 mr-1.5" /> Undo AI
            </Button>
          )}
          <Button onClick={handleSaveDraft} disabled={Boolean(busy)}>
            <Save className="w-4 h-4 mr-1.5" /> {busy === 'save' ? 'Saving...' : 'Save Draft'}
          </Button>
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

          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={handleOutline} disabled={Boolean(busy)}>
              <Sparkles className="w-4 h-4 mr-1.5" /> {busy === 'outline' ? 'Outlining...' : 'Generate Outline'}
            </Button>
            <Button onClick={handleArticle} disabled={Boolean(busy)}>
              <FileText className="w-4 h-4 mr-1.5" /> {busy === 'article' ? 'Writing...' : 'Generate Article'}
            </Button>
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
        {articles.length === 0 ? (
          <Card className="p-4 text-sm text-[#5C5C66]">No articles yet. Generate and save a draft above.</Card>
        ) : (
          articles.map((art) => (
            <Card key={art._id} className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-medium text-on-surface">{art.title || 'Untitled Article'}</h3>
                <p className="text-body-sm text-on-surface-variant">
                  DEV.to · Updated {new Date(art.updatedAt).toLocaleString()}
                </p>
              </div>
              <StatusBadge status={art.status} />
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
