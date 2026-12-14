import { useState, useEffect } from 'react';
import { Sparkles, RefreshCw, Wand2, Languages, Layers, ImageOff, Undo2, Clock } from 'lucide-react';
import { api } from '../../lib/api';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { useToast } from '../ui/Toast';

export function AiPromptPanel({
  body,
  setBody,
  contentId,
  onGeneratedPosts,
  onUndoAvailable,
  canUndo,
  onUndo,
}) {
  const { addToast } = useToast();
  const [brief, setBrief] = useState('');
  const [tone, setTone] = useState('');
  const [targetLang, setTargetLang] = useState('Spanish');
  const [busy, setBusy] = useState(null);
  const [aiStatus, setAiStatus] = useState({ mockMode: true, imageAvailable: false, imageReason: 'Checking...' });
  const [bestTime, setBestTime] = useState(null);
  const [alternatives, setAlternatives] = useState([]);

  useEffect(() => {
    api.get('/api/ai/status').then(setAiStatus).catch(() => {});
    api.get('/api/ai/best-time').then(setBestTime).catch(() => {});
  }, []);

  async function runAction(key, fn) {
    if (busy) return;
    setBusy(key);
    try {
      await fn();
    } catch (err) {
      addToast(err.message || 'AI request failed', 'error');
    } finally {
      setBusy(null);
    }
  }

  const handleGenerate = () =>
    runAction('generate', async () => {
      if (!brief.trim()) return addToast('Enter a brief first', 'error');
      const res = await api.post('/api/ai/generate-social', {
        brief,
        tone: tone || undefined,
        platforms: ['instagram', 'linkedin', 'facebook', 'x'],
      });
      onGeneratedPosts(res.data.posts);
      addToast(res.mock ? 'Generated posts (mock mode)' : 'Generated posts with Gemini', 'success');
    });

  const handleTransform = (action) =>
    runAction(action, async () => {
      if (!body.trim()) return addToast('Write or generate some text first', 'error');
      const res = await api.post('/api/ai/transform', {
        action,
        text: body,
        targetLanguage: targetLang,
      });
      if (action === 'alternatives') {
        setAlternatives(res.data.alternatives || []);
        addToast('Generated 3 alternatives', 'success');
      } else {
        onUndoAvailable(body);
        setBody(res.data.text);
        addToast(`Applied ${action.replace('_', ' ')}`, 'success');
      }
    });

  const handleCampaign = () =>
    runAction('campaign', async () => {
      if (!brief.trim()) return addToast('Enter a brief for the campaign', 'error');
      const res = await api.post('/api/ai/campaign', { brief, platforms: ['linkedin', 'x'] });
      addToast(`Created ${res.drafts.length} campaign drafts (Days 0, 2, 4, 7) with UTM links`, 'success');
    });

  const handleTranslateDraft = () =>
    runAction('translate_draft', async () => {
      if (!contentId) return addToast('Save the draft first to create a linked translation', 'error');
      await api.post('/api/ai/translate-draft', { contentId, targetLanguage: targetLang });
      addToast(`Created linked ${targetLang} draft (needs its own approval)`, 'success');
    });

  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#087F5B]" />
          <h3 className="font-semibold text-[#171717]">AI Content Studio</h3>
        </div>
        {aiStatus.mockMode && (
          <span className="text-xs px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#D97706] font-medium">
            Mock Mode
          </span>
        )}
      </div>

      <textarea
        rows={3}
        value={brief}
        onChange={(e) => setBrief(e.target.value)}
        placeholder="Describe your post or campaign brief..."
        className="w-full rounded-xl border border-[#E2E1EC] bg-white/80 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#087F5B]"
      />

      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          value={tone}
          onChange={(e) => setTone(e.target.value)}
          placeholder="Tone override (optional)"
          className="flex-1 min-w-[140px] rounded-xl border border-[#E2E1EC] bg-white/80 px-3 py-1.5 text-sm"
        />
        <Button onClick={handleGenerate} disabled={Boolean(busy)}>
          <Sparkles className="w-4 h-4 mr-1.5" />
          {busy === 'generate' ? 'Generating...' : 'Generate Posts'}
        </Button>
        <Button variant="secondary" onClick={handleCampaign} disabled={Boolean(busy)}>
          <Layers className="w-4 h-4 mr-1.5" />
          {busy === 'campaign' ? 'Creating...' : 'Generate Social Campaign'}
        </Button>
      </div>

      <div className="flex flex-wrap gap-2 pt-2 border-t border-[#E2E1EC]">
        <Button variant="secondary" size="sm" onClick={() => handleTransform('regenerate')} disabled={Boolean(busy)}>
          <RefreshCw className="w-3.5 h-3.5 mr-1" />
          {busy === 'regenerate' ? 'Working...' : 'Regenerate'}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => handleTransform('improve_clarity')} disabled={Boolean(busy)}>
          <Wand2 className="w-3.5 h-3.5 mr-1" />
          {busy === 'improve_clarity' ? 'Refining...' : 'Improve Clarity'}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => handleTransform('alternatives')} disabled={Boolean(busy)}>
          {busy === 'alternatives' ? 'Loading...' : 'Alternatives'}
        </Button>
        <select
          value={targetLang}
          onChange={(e) => setTargetLang(e.target.value)}
          className="rounded-xl border border-[#E2E1EC] bg-white px-2.5 py-1 text-xs"
        >
          <option value="Spanish">Spanish</option>
          <option value="French">French</option>
          <option value="German">German</option>
          <option value="Japanese">Japanese</option>
        </select>
        <Button variant="secondary" size="sm" onClick={() => handleTransform('translate')} disabled={Boolean(busy)}>
          <Languages className="w-3.5 h-3.5 mr-1" />
          Translate
        </Button>
        {contentId && (
          <Button variant="secondary" size="sm" onClick={handleTranslateDraft} disabled={Boolean(busy)}>
            {busy === 'translate_draft' ? 'Saving...' : 'Save Linked Translation'}
          </Button>
        )}
        {canUndo && (
          <Button variant="secondary" size="sm" onClick={onUndo}>
            <Undo2 className="w-3.5 h-3.5 mr-1" />
            Undo AI
          </Button>
        )}
      </div>

      {alternatives.length > 0 && (
        <div className="space-y-1.5 pt-2 border-t border-[#E2E1EC]">
          <p className="text-xs font-medium text-[#5C5C66]">Alternatives (click to apply):</p>
          {alternatives.map((alt, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                onUndoAvailable(body);
                setBody(alt);
              }}
              className="w-full text-left text-xs p-2 rounded-lg bg-[#F8F7FC] hover:bg-[#E6F8F1] border border-[#E2E1EC] transition"
            >
              {alt}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E1EC] text-xs">
        <div className="flex items-center gap-1.5 text-[#5C5C66]">
          <Clock className="w-3.5 h-3.5 text-[#087F5B]" />
          <span>
            Best time: <strong>{bestTime?.recommendations?.[0]?.label || 'Tue 09:00 EST'}</strong>{' '}
            <span className="text-[#777782]">({bestTime?.label || 'Industry default'})</span>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" disabled title={aiStatus.imageReason}>
            <ImageOff className="w-3.5 h-3.5 mr-1" />
            Generate Image
          </Button>
          <span className="text-[11px] text-[#777782]">{aiStatus.imageReason}</span>
        </div>
      </div>
    </Card>
  );
}
