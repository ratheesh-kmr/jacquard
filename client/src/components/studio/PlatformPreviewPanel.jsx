import { useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '../ui/Button';

const PLATFORMS = [
  { id: 'linkedin', label: 'LinkedIn', limit: 3000, handle: 'Jacquard.Ai', subtitle: 'AI Brand Governance · 1st', demo: false },
  { id: 'devto', label: 'DEV.to', limit: 25000, handle: 'jacquard_ai', subtitle: 'Posted just now · 3 min read', demo: false },
  { id: 'instagram', label: 'Instagram', limit: 2200, handle: 'jacquard.ai', subtitle: 'Studio Collection', demo: true },
  { id: 'facebook', label: 'Facebook', limit: 63206, handle: 'Jacquard.Ai', subtitle: 'Just now · Public', demo: true },
  { id: 'x', label: 'X', limit: 280, handle: '@jacquard_ai', subtitle: 'now', demo: true },
  { id: 'wordpress', label: 'WordPress', limit: 50000, handle: 'jacquard.ai/blog', subtitle: 'Published preview', demo: true },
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
    <aside className="rounded-xl bg-surface-container-lowest/85 backdrop-blur-xl border border-outline-variant p-5 shadow-sm flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-headline text-headline-sm text-on-surface">Live Previews</h2>
        <div className="flex items-center gap-2">
          {brandFitScore > 0 && (
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-soft text-primary text-label-md font-label">
              Brand Fit {brandFitScore}/100
            </span>
          )}
          <span className={`font-mono text-mono-sm tabular-nums ${overLimit ? 'text-error font-semibold' : 'text-on-surface-variant'}`}>
            {fullText.length.toLocaleString()} / {activeMeta.limit.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Platform Tabs */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 p-1 rounded-full bg-surface-container-low">
        {PLATFORMS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setActive(p.id)}
            className={`py-1.5 px-2 rounded-full text-label-md font-label transition truncate ${
              active === p.id
                ? 'bg-surface-container-lowest text-on-surface shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {p.label}
            {p.demo && <span className="ml-1 text-[10px] opacity-65">Demo</span>}
          </button>
        ))}
      </div>

      {/* Authentic Platform Post Mocks */}
      {active === 'linkedin' && (
        <div className="rounded-xl bg-surface-container-lowest border border-outline-variant overflow-hidden flex flex-col">
          <div className="flex items-start justify-between px-3.5 pt-3.5 pb-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center text-xs font-bold">JA</div>
              <div>
                <p className="font-label text-label-md text-on-surface leading-tight">{activeMeta.handle}</p>
                <p className="font-label text-label-md text-on-surface-variant leading-tight">{activeMeta.subtitle}</p>
              </div>
            </div>
            <span className="material-symbols-outlined text-on-surface-variant text-title-md">more_horiz</span>
          </div>
          <div className="px-3.5 pb-3 space-y-2">
            <p className="font-body text-body-sm text-on-surface whitespace-pre-line min-h-[64px]">
              {displayText || 'Start typing or generate content to preview your LinkedIn post.'}
            </p>
            <TagList tags={tags} active={active} onRemove={(t) => setRemovedTags((p) => ({ ...p, [`${active}:${t}`]: true }))} />
          </div>
          {mediaUrl && <img src={mediaUrl} alt="LinkedIn media" className="w-full h-52 object-cover border-t border-outline-variant" />}
          <div className="flex items-center justify-between px-4 py-2.5 border-t border-outline-variant text-on-surface-variant text-label-md">
            <span className="inline-flex items-center gap-1"><span className="material-symbols-outlined text-[18px]">thumb_up</span> Like</span>
            <span className="inline-flex items-center gap-1"><span className="material-symbols-outlined text-[18px]">chat_bubble</span> Comment</span>
            <span className="inline-flex items-center gap-1"><span className="material-symbols-outlined text-[18px]">repeat</span> Repost</span>
            <span className="inline-flex items-center gap-1"><span className="material-symbols-outlined text-[18px]">send</span> Send</span>
          </div>
        </div>
      )}

      {active === 'devto' && (
        <div className="rounded-xl bg-surface-container-lowest border border-outline-variant overflow-hidden flex flex-col">
          {mediaUrl && <img src={mediaUrl} alt="DEV.to cover" className="w-full h-44 object-cover border-b border-outline-variant" />}
          <div className="p-4 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-on-surface text-surface flex items-center justify-center text-xs font-bold">JA</div>
              <div>
                <p className="font-label text-label-md text-on-surface leading-tight">{activeMeta.handle}</p>
                <p className="font-label text-label-md text-on-surface-variant leading-tight">{activeMeta.subtitle}</p>
              </div>
            </div>
            {title && <h3 className="font-headline text-title-md text-on-surface">{title}</h3>}
            <p className="font-body text-body-sm text-on-surface whitespace-pre-line min-h-[64px]">
              {displayText || 'Start typing or generate content to preview your DEV.to article.'}
            </p>
            <TagList tags={tags} active={active} onRemove={(t) => setRemovedTags((p) => ({ ...p, [`${active}:${t}`]: true }))} />
            <div className="flex items-center justify-between pt-2 border-t border-outline-variant text-on-surface-variant text-label-md">
              <div className="flex items-center gap-4">
                <span>❤️ 0 reactions</span>
                <span>💬 0 comments</span>
              </div>
              <span className="material-symbols-outlined text-[18px]">bookmark</span>
            </div>
          </div>
        </div>
      )}

      {active === 'instagram' && (
        <div className="rounded-xl bg-surface-container-lowest border border-outline-variant overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-3.5 py-2.5">
            <div className="flex items-center gap-2.5">
              <span className="p-0.5 rounded-full bg-primary/20">
                <div className="w-7 h-7 rounded-full bg-primary text-on-primary flex items-center justify-center text-[10px] font-bold">JA</div>
              </span>
              <div>
                <p className="font-label text-label-md text-on-surface leading-tight">{activeMeta.handle}</p>
                <p className="font-label text-label-md text-on-surface-variant leading-tight">{activeMeta.subtitle}</p>
              </div>
            </div>
            <span className="material-symbols-outlined text-on-surface-variant text-title-md">more_horiz</span>
          </div>
          {mediaUrl ? (
            <img src={mediaUrl} alt="Instagram media" className="w-full h-56 object-cover" />
          ) : (
            <div className="w-full h-44 bg-surface-container-low flex items-center justify-center text-label-md text-on-surface-variant">
              Instagram Media Preview
            </div>
          )}
          <div className="flex items-center justify-between px-3.5 pt-2.5 pb-1.5 text-on-surface">
            <div className="flex items-center gap-3.5">
              <span className="material-symbols-outlined text-headline-sm">favorite</span>
              <span className="material-symbols-outlined text-headline-sm">chat_bubble</span>
              <span className="material-symbols-outlined text-headline-sm">send</span>
            </div>
            <span className="material-symbols-outlined text-headline-sm">bookmark</span>
          </div>
          <div className="px-3.5 pb-3.5 flex flex-col gap-1">
            <p className="font-body text-body-sm text-on-surface whitespace-pre-line">
              <span className="font-label text-label-md mr-1">{activeMeta.handle}</span>
              {displayText || 'Your Instagram caption will appear here.'}
            </p>
            <TagList tags={tags} active={active} onRemove={(t) => setRemovedTags((p) => ({ ...p, [`${active}:${t}`]: true }))} />
            <p className="font-label text-label-md text-on-surface-variant">Just now</p>
          </div>
        </div>
      )}

      {active === 'x' && (
        <div className="rounded-xl bg-surface-container-lowest border border-outline-variant p-3.5 flex gap-2.5">
          <div className="w-9 h-9 rounded-full bg-on-surface text-surface flex items-center justify-center text-xs font-bold shrink-0">JA</div>
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center gap-1.5">
              <span className="font-label text-label-md text-on-surface">Jacquard.Ai</span>
              <span className="font-label text-label-md text-on-surface-variant">{activeMeta.handle} · {activeMeta.subtitle}</span>
            </div>
            <p className="font-body text-body-sm text-on-surface whitespace-pre-line min-h-[56px]">
              {displayText || 'What is happening?!'}
            </p>
            {mediaUrl && <img src={mediaUrl} alt="X media" className="w-full h-44 object-cover rounded-xl border border-outline-variant" />}
            <TagList tags={tags} active={active} onRemove={(t) => setRemovedTags((p) => ({ ...p, [`${active}:${t}`]: true }))} />
            <div className="flex items-center justify-between pt-1 text-on-surface-variant max-w-xs">
              <span className="material-symbols-outlined text-[18px]">chat_bubble</span>
              <span className="material-symbols-outlined text-[18px]">repeat</span>
              <span className="material-symbols-outlined text-[18px]">favorite</span>
              <span className="material-symbols-outlined text-[18px]">bookmark</span>
            </div>
          </div>
        </div>
      )}

      {(active === 'facebook' || active === 'wordpress') && (
        <div className="rounded-xl bg-surface-container-lowest border border-outline-variant overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-3.5 pt-3.5 pb-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center text-xs font-bold">JA</div>
              <div>
                <p className="font-label text-label-md text-on-surface leading-tight">{activeMeta.handle}</p>
                <p className="font-label text-label-md text-on-surface-variant leading-tight">{activeMeta.subtitle}</p>
              </div>
            </div>
            <span className="material-symbols-outlined text-on-surface-variant text-title-md">more_horiz</span>
          </div>
          <div className="px-3.5 pb-3 space-y-2">
            {title && active === 'wordpress' && <h3 className="font-headline text-title-md text-on-surface">{title}</h3>}
            <p className="font-body text-body-sm text-on-surface whitespace-pre-line min-h-[64px]">
              {displayText || `Start typing or generate content to preview on ${activeMeta.label}.`}
            </p>
            <TagList tags={tags} active={active} onRemove={(t) => setRemovedTags((p) => ({ ...p, [`${active}:${t}`]: true }))} />
          </div>
          {mediaUrl && <img src={mediaUrl} alt={`${activeMeta.label} media`} className="w-full h-48 object-cover border-t border-outline-variant" />}
          <div className="flex items-center justify-between px-4 py-2.5 border-t border-outline-variant text-on-surface-variant text-label-md">
            <span className="inline-flex items-center gap-1"><span className="material-symbols-outlined text-[18px]">thumb_up</span> Like</span>
            <span className="inline-flex items-center gap-1"><span className="material-symbols-outlined text-[18px]">chat_bubble</span> Comment</span>
            <span className="inline-flex items-center gap-1"><span className="material-symbols-outlined text-[18px]">share</span> Share</span>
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
    </aside>
  );
}

function TagList({ tags, active, onRemove }) {
  if (!tags.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {tags.map((tag) => (
        <span
          key={`${active}:${tag}`}
          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-label-md font-label bg-emerald-soft text-primary"
        >
          {tag}
          <button type="button" onClick={() => onRemove(tag)} className="hover:text-on-surface">
            <X className="w-3 h-3" />
          </button>
        </span>
      ))}
    </div>
  );
}
