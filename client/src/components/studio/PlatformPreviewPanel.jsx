import { useState } from 'react';
import { X, Heart, MessageCircle, Repeat2, Share2, Bookmark, ThumbsUp, Send, Globe, MoreHorizontal, BarChart2 } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';

const PLATFORMS = [
  { id: 'linkedin', label: 'LinkedIn', limit: 3000, handle: 'Jacquard.Ai · Official', demo: false },
  { id: 'devto', label: 'DEV.to', limit: 25000, handle: 'jacquard_ai', demo: false },
  { id: 'instagram', label: 'Instagram', limit: 2200, handle: '@jacquard.ai', demo: true },
  { id: 'facebook', label: 'Facebook', limit: 63206, handle: 'Jacquard.Ai', demo: true },
  { id: 'x', label: 'X', limit: 280, handle: '@jacquard_ai', demo: true },
  { id: 'wordpress', label: 'WordPress', limit: 50000, handle: 'jacquard.ai/blog', demo: true },
];

export function PlatformPreviewPanel({ generatedPosts = {}, body = '', title = '', mediaUrl = '', onApplyToEditor }) {
  const [active, setActive] = useState('linkedin');
  const [removedTags, setRemovedTags] = useState({});

  const current = generatedPosts[active] || { text: body || '', hashtags: [] };
  const activeMeta = PLATFORMS.find((p) => p.id === active) || PLATFORMS[0];
  const tags = (current.hashtags || []).filter((t) => !removedTags[`${active}:${t}`]);
  const displayText = current.text || body || '';
  const fullText = [displayText, tags.join(' ')].filter(Boolean).join('\n\n');
  const overLimit = fullText.length > activeMeta.limit;
  const brandFitScore = displayText
    ? Math.min(98, 78 + (tags.length > 0 ? 12 : 0) + (displayText.length > 40 ? 8 : 0))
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

      {/* Meta bar: Brand Fit + Character Counter */}
      <div className="flex items-center justify-between text-xs text-[#5C5C66]">
        <span className="font-medium text-[#171717]">{activeMeta.label} Live View</span>
        <div className="flex items-center gap-2">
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

      {/* Platform-Specific Preview Card */}
      {active === 'linkedin' && (
        <div className="rounded-xl border border-[#E0DFDC] bg-white p-4 space-y-3 shadow-sm">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-10 w-10 rounded-full bg-[#0A66C2] text-white flex items-center justify-center text-xs font-bold">JA</div>
              <div>
                <div className="text-sm font-semibold text-[#171717]">Jacquard.Ai <span className="text-xs font-normal text-[#666]">· 1st</span></div>
                <div className="text-[11px] text-[#666] flex items-center gap-1">AI Brand Governance · Just now · <Globe className="w-3 h-3" /></div>
              </div>
            </div>
            <MoreHorizontal className="w-4 h-4 text-[#666]" />
          </div>
          <p className="text-sm text-[#171717] whitespace-pre-wrap leading-relaxed min-h-[72px]">
            {displayText || 'Start typing or generate content to see your LinkedIn post...'}
          </p>
          {mediaUrl && <img src={mediaUrl} alt="LinkedIn media" className="w-full max-h-56 object-cover rounded-lg border border-[#E0DFDC]" />}
          <TagList tags={tags} active={active} onRemove={(t) => setRemovedTags((p) => ({ ...p, [`${active}:${t}`]: true }))} />
          <div className="flex items-center justify-between pt-2 border-t border-[#EBEBEB] text-xs font-medium text-[#666]">
            <span className="inline-flex items-center gap-1"><ThumbsUp className="w-3.5 h-3.5" /> Like</span>
            <span className="inline-flex items-center gap-1"><MessageCircle className="w-3.5 h-3.5" /> Comment</span>
            <span className="inline-flex items-center gap-1"><Repeat2 className="w-3.5 h-3.5" /> Repost</span>
            <span className="inline-flex items-center gap-1"><Send className="w-3.5 h-3.5" /> Send</span>
          </div>
        </div>
      )}

      {active === 'devto' && (
        <div className="rounded-xl border border-[#D4D4D8] bg-white overflow-hidden shadow-sm">
          {mediaUrl && <img src={mediaUrl} alt="DEV.to cover" className="w-full max-h-48 object-cover" />}
          <div className="p-4 space-y-3">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-[#171717] text-white flex items-center justify-center text-xs font-bold">JA</div>
              <div>
                <div className="text-sm font-semibold text-[#171717]">{activeMeta.handle}</div>
                <div className="text-[11px] text-[#71717A]">Posted just now · 3 min read</div>
              </div>
            </div>
            {title && <h4 className="text-lg font-bold text-[#171717]">{title}</h4>}
            <p className="text-sm text-[#27272A] whitespace-pre-wrap leading-relaxed min-h-[72px]">
              {displayText || 'Start typing or generate content to preview your DEV.to article...'}
            </p>
            <TagList tags={tags} active={active} onRemove={(t) => setRemovedTags((p) => ({ ...p, [`${active}:${t}`]: true }))} />
            <div className="flex items-center justify-between pt-2 border-t border-[#F4F4F5] text-xs text-[#52525B]">
              <div className="flex items-center gap-4">
                <span>❤️ 0 reactions</span>
                <span>💬 0 comments</span>
              </div>
              <Bookmark className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>
      )}

      {active === 'instagram' && (
        <div className="rounded-xl border border-[#DBDBDB] bg-white overflow-hidden shadow-sm max-w-md mx-auto">
          <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-[#EFEFEF]">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-full bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white flex items-center justify-center text-[10px] font-bold">JA</div>
              <span className="text-xs font-semibold text-[#262626]">{activeMeta.handle}</span>
            </div>
            <MoreHorizontal className="w-4 h-4 text-[#262626]" />
          </div>
          {mediaUrl ? (
            <img src={mediaUrl} alt="Instagram media" className="w-full aspect-square object-cover" />
          ) : (
            <div className="w-full h-40 bg-[#FAFAFA] flex items-center justify-center text-xs text-[#8E8E8E] border-b border-[#EFEFEF]">
              Instagram Media Preview (1:1)
            </div>
          )}
          <div className="p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[#262626]">
              <div className="flex items-center gap-3">
                <Heart className="w-4 h-4" />
                <MessageCircle className="w-4 h-4" />
                <Send className="w-4 h-4" />
              </div>
              <Bookmark className="w-4 h-4" />
            </div>
            <p className="text-xs text-[#262626] whitespace-pre-wrap leading-relaxed">
              <span className="font-semibold mr-1.5">jacquard.ai</span>
              {displayText || 'Your Instagram caption will appear here...'}
            </p>
            <TagList tags={tags} active={active} onRemove={(t) => setRemovedTags((p) => ({ ...p, [`${active}:${t}`]: true }))} />
          </div>
        </div>
      )}

      {active === 'x' && (
        <div className="rounded-xl border border-[#EFF3F4] bg-white p-4 space-y-2.5 shadow-sm">
          <div className="flex items-start gap-2.5">
            <div className="h-9 w-9 rounded-full bg-[#0F1419] text-white flex items-center justify-center text-xs font-bold shrink-0">JA</div>
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex items-center gap-1.5 text-sm">
                <span className="font-bold text-[#0F1419]">Jacquard.Ai</span>
                <span className="text-[#536471] text-xs">{activeMeta.handle} · now</span>
              </div>
              <p className="text-sm text-[#0F1419] whitespace-pre-wrap leading-snug min-h-[56px]">
                {displayText || 'What is happening?!'}
              </p>
              {mediaUrl && <img src={mediaUrl} alt="X media" className="w-full max-h-52 object-cover rounded-xl border border-[#EFF3F4]" />}
              <TagList tags={tags} active={active} onRemove={(t) => setRemovedTags((p) => ({ ...p, [`${active}:${t}`]: true }))} />
              <div className="flex items-center justify-between pt-2 text-xs text-[#536471] max-w-xs">
                <span className="inline-flex items-center gap-1"><MessageCircle className="w-3.5 h-3.5" /> 0</span>
                <span className="inline-flex items-center gap-1"><Repeat2 className="w-3.5 h-3.5" /> 0</span>
                <span className="inline-flex items-center gap-1"><Heart className="w-3.5 h-3.5" /> 0</span>
                <span className="inline-flex items-center gap-1"><BarChart2 className="w-3.5 h-3.5" /> 0</span>
                <Bookmark className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>
        </div>
      )}

      {(active === 'facebook' || active === 'wordpress') && (
        <div className="rounded-xl border border-[#E2E1EC] bg-white p-4 space-y-3 shadow-sm">
          <div className="flex items-center gap-2.5 border-b border-[#F1F0F7] pb-2.5">
            <div className="h-9 w-9 rounded-full bg-[#1877F2] text-white flex items-center justify-center text-xs font-bold">JA</div>
            <div>
              <div className="text-sm font-semibold text-[#171717]">{activeMeta.handle}</div>
              <div className="text-[11px] text-[#5C5C66]">Just now · {activeMeta.label}</div>
            </div>
          </div>
          {title && active === 'wordpress' && <h4 className="text-base font-bold text-[#171717]">{title}</h4>}
          <p className="text-sm text-[#171717] whitespace-pre-wrap min-h-[72px] leading-relaxed">
            {displayText || `Start typing or generate content to preview on ${activeMeta.label}...`}
          </p>
          {mediaUrl && <img src={mediaUrl} alt={`${activeMeta.label} media`} className="w-full max-h-52 object-cover rounded-lg" />}
          <TagList tags={tags} active={active} onRemove={(t) => setRemovedTags((p) => ({ ...p, [`${active}:${t}`]: true }))} />
          <div className="flex items-center justify-between pt-2 border-t border-[#F1F0F7] text-xs text-[#5C5C66]">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1"><ThumbsUp className="w-3.5 h-3.5" /> Like</span>
              <span className="inline-flex items-center gap-1"><MessageCircle className="w-3.5 h-3.5" /> Comment</span>
              <span className="inline-flex items-center gap-1"><Share2 className="w-3.5 h-3.5" /> Share</span>
            </div>
            <Bookmark className="w-3.5 h-3.5" />
          </div>
        </div>
      )}

      {generatedPosts[active]?.text && (
        <div className="flex justify-end">
          <Button size="sm" variant="secondary" onClick={() => onApplyToEditor?.(fullText)}>
            Apply {activeMeta.label} Draft to Editor
          </Button>
        </div>
      )}
    </Card>
  );
}

function TagList({ tags, active, onRemove }) {
  if (!tags.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {tags.map((tag) => (
        <span
          key={`${active}:${tag}`}
          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs bg-[#E6F8F1] text-[#087F5B]"
        >
          {tag}
          <button type="button" onClick={() => onRemove(tag)} className="hover:text-[#171717]">
            <X className="w-3 h-3" />
          </button>
        </span>
      ))}
    </div>
  );
}
