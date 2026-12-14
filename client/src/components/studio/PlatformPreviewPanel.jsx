import { useState } from 'react';
import { X, Heart, MessageCircle, Repeat2, Share2, Bookmark, ThumbsUp } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';

const PLATFORMS = [
  { id: 'linkedin', label: 'LinkedIn', limit: 3000, handle: 'Jacquard.Ai · Official', demo: false },
  { id: 'devto', label: 'DEV.to', limit: 25000, handle: 'jacquard_ai · Forem', demo: false },
  { id: 'instagram', label: 'Instagram', limit: 2200, handle: '@jacquard.ai', demo: true },
  { id: 'facebook', label: 'Facebook', limit: 63206, handle: 'Jacquard.Ai', demo: true },
  { id: 'x', label: 'X', limit: 280, handle: '@jacquard_ai', demo: true },
  { id: 'wordpress', label: 'WordPress', limit: 50000, handle: 'jacquard.ai/blog', demo: true },
];

export function PlatformPreviewPanel({ generatedPosts, body, onApplyToEditor }) {
  const [active, setActive] = useState('linkedin');
  const [removedTags, setRemovedTags] = useState({});

  const current = generatedPosts[active] || { text: body || '', hashtags: [] };
  const activeMeta = PLATFORMS.find((p) => p.id === active) || PLATFORMS[0];
  const tags = (current.hashtags || []).filter((t) => !removedTags[`${active}:${t}`]);
  const fullText = [current.text, tags.join(' ')].filter(Boolean).join('\n\n');
  const overLimit = fullText.length > activeMeta.limit;
  const brandFitScore = current.text
    ? Math.min(98, 78 + (tags.length > 0 ? 12 : 0) + (current.text.length > 40 ? 8 : 0))
    : 0;

  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h3 className="font-semibold text-[#171717]">Live Platform Previews</h3>
        <div className="flex flex-wrap gap-1 bg-[#EFEEF6] p-1 rounded-xl">
          {PLATFORMS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setActive(p.id)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                active === p.id ? 'bg-white text-[#087F5B] shadow-sm' : 'text-[#5C5C66] hover:text-[#171717]'
              }`}
            >
              {p.label}
              {p.demo && <span className="ml-1 text-[10px] opacity-70">Demo</span>}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-[#E2E1EC] bg-white p-4 space-y-3 shadow-sm">
        <div className="flex items-center justify-between gap-2 border-b border-[#F1F0F7] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-full bg-[#087F5B] text-white flex items-center justify-center text-xs font-bold">
              JA
            </div>
            <div>
              <div className="text-sm font-semibold text-[#171717]">{activeMeta.handle}</div>
              <div className="text-[11px] text-[#5C5C66]">Just now · {activeMeta.label}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {brandFitScore > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-[#E6F8F1] text-[#087F5B] text-xs font-medium">
                Brand Fit {brandFitScore}/100
              </span>
            )}
            <span className={`font-mono text-xs ${overLimit ? 'text-[#DC2626] font-semibold' : 'text-[#5C5C66]'}`}>
              {fullText.length}/{activeMeta.limit}
            </span>
          </div>
        </div>

        <p className="text-sm text-[#171717] whitespace-pre-wrap min-h-[84px] leading-relaxed">
          {current.text || 'Generate or type content to preview it here.'}
        </p>

        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs bg-[#E6F8F1] text-[#087F5B]"
              >
                {tag}
                <button
                  type="button"
                  onClick={() => setRemovedTags((prev) => ({ ...prev, [`${active}:${tag}`]: true }))}
                  className="hover:text-[#171717]"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-[#F1F0F7] text-xs text-[#5C5C66]">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1">
              {active === 'linkedin' || active === 'facebook' ? (
                <ThumbsUp className="w-3.5 h-3.5" />
              ) : (
                <Heart className="w-3.5 h-3.5" />
              )}
              Like
            </span>
            <span className="inline-flex items-center gap-1">
              <MessageCircle className="w-3.5 h-3.5" /> Comment
            </span>
            <span className="inline-flex items-center gap-1">
              {active === 'x' ? <Repeat2 className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
              {active === 'x' ? 'Repost' : 'Share'}
            </span>
          </div>
          <Bookmark className="w-3.5 h-3.5" />
        </div>
      </div>

      {generatedPosts[active]?.text && (
        <div className="flex justify-end">
          <Button size="sm" variant="secondary" onClick={() => onApplyToEditor(fullText)}>
            Apply {activeMeta.label} Draft to Editor
          </Button>
        </div>
      )}
    </Card>
  );
}
