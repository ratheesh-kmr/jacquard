import { useState } from 'react';
import { X } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';

const PLATFORMS = [
  { id: 'instagram', label: 'Instagram', limit: 2200 },
  { id: 'linkedin', label: 'LinkedIn', limit: 3000 },
  { id: 'facebook', label: 'Facebook', limit: 63206 },
  { id: 'x', label: 'X', limit: 280 },
];

export function PlatformPreviewPanel({ generatedPosts, body, onApplyToEditor }) {
  const [active, setActive] = useState('linkedin');
  const [removedTags, setRemovedTags] = useState({});

  const current = generatedPosts[active] || { text: body || '', hashtags: [] };
  const activeMeta = PLATFORMS.find((p) => p.id === active) || PLATFORMS[0];
  const tags = (current.hashtags || []).filter((t) => !removedTags[`${active}:${t}`]);
  const fullText = [current.text, tags.join(' ')].filter(Boolean).join('\n\n');
  const overLimit = fullText.length > activeMeta.limit;
  const brandFitScore = current.text ? Math.min(98, 78 + (tags.length > 0 ? 12 : 0) + (current.text.length > 40 ? 8 : 0)) : 0;

  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h3 className="font-semibold text-[#171717]">Live Platform Previews</h3>
        <div className="flex gap-1 bg-[#EFEEF6] p-1 rounded-xl">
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
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-[#E2E1EC] bg-white p-4 space-y-3">
        <div className="flex items-center justify-between text-xs text-[#5C5C66]">
          <span className="font-semibold text-[#171717]">Jacquard.Ai · {activeMeta.label}</span>
          <div className="flex items-center gap-3">
            {brandFitScore > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-[#E6F8F1] text-[#087F5B] font-medium">
                Brand Fit {brandFitScore}/100
              </span>
            )}
            <span className={`font-mono ${overLimit ? 'text-[#DC2626] font-semibold' : ''}`}>
              {fullText.length}/{activeMeta.limit}
            </span>
          </div>
        </div>

        <p className="text-sm text-[#171717] whitespace-pre-wrap min-h-[72px]">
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
