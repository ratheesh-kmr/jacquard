import { DateTime } from 'luxon';

export function WeekView({ days, targetsByDay, todayIso, onSelect, onDropDay, dragOverDay, setDragOverDay, onDragStart }) {
  return (
    <section className="rounded-2xl bg-surface-container-lowest/85 backdrop-blur-xl border border-outline-variant shadow-sm overflow-x-auto">
      <div className="min-w-[900px] grid grid-cols-7 divide-x divide-outline-variant/60">
        {days.map((day) => {
          const iso = day.toISODate();
          const isToday = iso === todayIso;
          const items = targetsByDay[iso] || [];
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
              className={`min-h-[360px] p-3 flex flex-col gap-2 transition-colors ${
                isDragOver ? 'bg-emerald-soft/60 ring-2 ring-inset ring-primary/40' : isToday ? 'bg-emerald-soft/40' : ''
              }`}
            >
              <div className="flex items-center justify-between border-b border-outline-variant/50 pb-2">
                <span className="font-label text-label-md text-on-surface-variant">{day.toFormat('ccc')}</span>
                <span
                  className={`font-label text-label-md tabular-nums ${
                    isToday ? 'px-2 py-0.5 rounded-full bg-surface-container-lowest text-on-surface border border-primary/40' : 'text-on-surface'
                  }`}
                >
                  {day.day}
                </span>
              </div>
              {items.map((t) => (
                <button
                  key={t._id}
                  type="button"
                  draggable={t.status !== 'published'}
                  onDragStart={() => onDragStart(t)}
                  onClick={() => onSelect(t)}
                  className="text-left rounded-lg bg-surface-container-lowest p-2 border border-outline-variant shadow-sm hover:border-primary/50 cursor-grab"
                >
                  <p className="font-label text-label-md text-on-surface truncate">{t.contentId?.title || 'Untitled'}</p>
                  <p className="font-label text-label-sm text-primary capitalize">
                    {t.platform} • {t.status}
                  </p>
                </button>
              ))}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function DayView({ day, items, timezone, onSelect }) {
  return (
    <section className="rounded-2xl bg-surface-container-lowest/85 backdrop-blur-xl border border-outline-variant shadow-sm p-6 space-y-4">
      <div className="flex items-center justify-between border-b border-outline-variant pb-3">
        <h2 className="font-headline text-headline-sm text-on-surface">{day.toFormat('cccc, MMMM d, yyyy')}</h2>
        <span className="font-mono text-mono-sm text-on-surface-variant">{items.length} scheduled</span>
      </div>
      {items.length === 0 ? (
        <p className="py-8 text-center font-body text-body-md text-on-surface-variant">No posts scheduled for this day.</p>
      ) : (
        <div className="space-y-3">
          {items.map((t) => {
            const dt = DateTime.fromISO(t.scheduledAt, { zone: 'utc' }).setZone(timezone);
            return (
              <button
                key={t._id}
                type="button"
                onClick={() => onSelect(t)}
                className="w-full text-left flex items-center justify-between rounded-xl bg-surface-container-low p-4 border border-outline-variant hover:border-primary/50"
              >
                <div className="min-w-0">
                  <p className="font-label text-label-lg text-on-surface truncate">{t.contentId?.title || 'Untitled'}</p>
                  <p className="font-body text-body-sm text-on-surface-variant truncate">{t.contentId?.body}</p>
                </div>
                <div className="shrink-0 text-right ml-4">
                  <p className="font-mono text-mono-sm text-primary">{dt.toFormat('h:mm a')}</p>
                  <p className="font-label text-label-sm capitalize text-on-surface-variant">
                    {t.platform} • {t.status}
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
