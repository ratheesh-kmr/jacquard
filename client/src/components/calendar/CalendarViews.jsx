import { DateTime } from 'luxon';
import { StatusBadge } from '../ui/StatusBadge';

const PLATFORM_STYLES = {
  instagram: 'bg-pink-50 text-pink-700 border-pink-200',
  linkedin: 'bg-sky-50 text-sky-700 border-sky-200',
  facebook: 'bg-blue-50 text-blue-700 border-blue-200',
  x: 'bg-slate-100 text-slate-800 border-slate-300',
  devto: 'bg-indigo-50 text-indigo-700 border-indigo-200',
};

export function formatPlatformLabel(platform) {
  if (platform === 'devto') return 'DEV.to';
  if (platform === 'x') return 'X';
  return platform;
}

function sortByScheduledTime(items) {
  return [...items].sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
}

export function WeekView({
  days,
  targetsByDay,
  todayIso,
  timezone,
  onSelect,
  onDropDay,
  dragOverDay,
  setDragOverDay,
  onDragStart,
}) {
  return (
    <section className="rounded-2xl bg-surface-container-lowest/85 backdrop-blur-xl border border-outline-variant shadow-sm overflow-x-auto">
      <div className="min-w-[960px] grid grid-cols-7 divide-x divide-outline-variant/60">
        {days.map((day) => {
          const iso = day.toISODate();
          const isToday = iso === todayIso;
          const items = sortByScheduledTime(targetsByDay[iso] || []);
          const isDragOver = dragOverDay === iso;
          return (
            <div
              key={iso}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverDay(iso);
              }}
              onDragLeave={() => setDragOverDay(null)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverDay(null);
                onDropDay(iso);
              }}
              className={`min-h-[420px] p-3 flex flex-col gap-2.5 transition-colors ${
                isDragOver ? 'bg-emerald-soft/60 ring-2 ring-inset ring-primary/40' : isToday ? 'bg-emerald-soft/40' : ''
              }`}
            >
              <div className="flex items-center justify-between border-b border-outline-variant/50 pb-2">
                <div className="flex items-center gap-1.5">
                  <span className="font-label text-label-md text-on-surface-variant">{day.toFormat('ccc')}</span>
                  <span
                    className={`font-label text-label-md tabular-nums ${
                      isToday
                        ? 'px-2 py-0.5 rounded-full bg-surface-container-lowest text-on-surface border border-primary/40'
                        : 'text-on-surface'
                    }`}
                  >
                    {day.day}
                  </span>
                </div>
                {items.length > 0 && (
                  <span className="font-mono text-[11px] text-on-surface-variant">{items.length}</span>
                )}
              </div>

              {items.length === 0 ? (
                <p className="py-6 text-center font-body text-body-sm text-on-surface-variant/70">No posts</p>
              ) : (
                items.map((t) => {
                  const dt = DateTime.fromISO(t.scheduledAt, { zone: 'utc' }).setZone(timezone);
                  const platformStyle = PLATFORM_STYLES[t.platform] || 'bg-surface-container text-on-surface border-outline-variant';
                  return (
                    <button
                      key={t._id}
                      type="button"
                      draggable={t.status !== 'published'}
                      onDragStart={() => onDragStart(t)}
                      onClick={() => onSelect(t)}
                      className="text-left rounded-xl bg-surface-container-lowest p-2.5 border border-outline-variant shadow-sm hover:border-primary/50 hover:shadow transition-all cursor-pointer flex flex-col gap-1.5"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className={`rounded-full border px-2 py-0.5 font-label text-[10px] font-medium capitalize ${platformStyle}`}>
                          {formatPlatformLabel(t.platform)}
                        </span>
                        <span className="font-mono text-[11px] text-primary tabular-nums">{dt.toFormat('h:mm a')}</span>
                      </div>
                      <p className="font-label text-label-md text-on-surface line-clamp-2 leading-snug">
                        {t.contentId?.title || 'Untitled'}
                      </p>
                      <div className="flex items-center justify-between gap-1 pt-0.5">
                        <StatusBadge status={t.status} />
                        {t.contentId?.type === 'article' && (
                          <span className="font-label text-[10px] text-on-surface-variant uppercase tracking-wide">Blog</span>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function DayView({ day, items, timezone, onSelect }) {
  const sortedItems = sortByScheduledTime(items);

  return (
    <section className="rounded-2xl bg-surface-container-lowest/85 backdrop-blur-xl border border-outline-variant shadow-sm p-6 space-y-4">
      <div className="flex items-center justify-between border-b border-outline-variant pb-3">
        <div>
          <h2 className="font-headline text-headline-sm text-on-surface">{day.toFormat('cccc, MMMM d, yyyy')}</h2>
          <p className="font-body text-body-sm text-on-surface-variant">Click any scheduled item to inspect full copy and metadata</p>
        </div>
        <span className="rounded-full bg-surface-container px-3 py-1 font-mono text-mono-sm text-on-surface-variant">
          {sortedItems.length} scheduled
        </span>
      </div>
      {sortedItems.length === 0 ? (
        <p className="py-10 text-center font-body text-body-md text-on-surface-variant">
          No posts scheduled for this day.
        </p>
      ) : (
        <div className="space-y-3">
          {sortedItems.map((t) => {
            const dt = DateTime.fromISO(t.scheduledAt, { zone: 'utc' }).setZone(timezone);
            const platformStyle = PLATFORM_STYLES[t.platform] || 'bg-surface-container text-on-surface border-outline-variant';
            return (
              <button
                key={t._id}
                type="button"
                onClick={() => onSelect(t)}
                className="w-full text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-surface-container-low p-4 border border-outline-variant hover:border-primary/50 hover:bg-surface-container-lowest transition-all cursor-pointer"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full border px-2.5 py-0.5 font-label text-label-sm font-medium capitalize ${platformStyle}`}>
                      {formatPlatformLabel(t.platform)}
                    </span>
                    <StatusBadge status={t.status} />
                    {t.contentId?.type === 'article' && (
                      <span className="rounded-full bg-emerald-soft px-2.5 py-0.5 font-label text-label-sm text-primary">
                        Blog Article
                      </span>
                    )}
                    {t.campaign && (
                      <span className="font-label text-label-sm text-on-surface-variant">• {t.campaign}</span>
                    )}
                  </div>
                  <p className="font-label text-label-lg text-on-surface truncate">{t.contentId?.title || 'Untitled'}</p>
                  <p className="font-body text-body-sm text-on-surface-variant line-clamp-2">{t.contentId?.body}</p>
                </div>
                <div className="shrink-0 sm:text-right sm:ml-4 flex sm:flex-col items-center sm:items-end justify-between gap-1">
                  <p className="font-mono text-mono-md font-medium text-primary tabular-nums">{dt.toFormat('h:mm a')}</p>
                  <p className="font-label text-label-sm text-on-surface-variant">
                    {t.accountId?.handle || formatPlatformLabel(t.platform)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
