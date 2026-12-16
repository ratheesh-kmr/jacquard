import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DateTime } from 'luxon';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ui/Toast';
import { CalendarDetailModal } from '../components/calendar/CalendarDetailModal';
import { WeekView, DayView, formatPlatformLabel } from '../components/calendar/CalendarViews';
import { buildMockCalendarTargets } from '../data/calendarMockData';
import { getWorkspaceHome } from '../../../shared/permissions';

const PLATFORMS = ['all', 'instagram', 'linkedin', 'facebook', 'x', 'devto'];

export function CalendarPage() {
  const { user } = useAuth();
  const tz = user?.timezone || DateTime.local().zoneName;
  const toast = useToast();
  const workspaceHome = getWorkspaceHome(user?.role);

  const [view, setView] = useState('month');
  const [cursor, setCursor] = useState(() => DateTime.now().setZone(tz).startOf('day'));
  const [platform, setPlatform] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [selectedTarget, setSelectedTarget] = useState(null);
  const [draggedTarget, setDraggedTarget] = useState(null);
  const [dragOverDay, setDragOverDay] = useState(null);
  const [mockTargets, setMockTargets] = useState(() => buildMockCalendarTargets(tz));

  const range = useMemo(() => {
    if (view === 'month') {
      const start = cursor.startOf('month').startOf('week');
      const end = cursor.endOf('month').endOf('week');
      return { start, end };
    }
    if (view === 'week') {
      return { start: cursor.startOf('week'), end: cursor.endOf('week') };
    }
    return { start: cursor.startOf('day'), end: cursor.endOf('day') };
  }, [cursor, view]);

  const targets = useMemo(() => {
    const startMs = range.start.toUTC().toMillis();
    const endMs = range.end.toUTC().toMillis();
    return mockTargets
      .filter((t) => {
        if (!t.scheduledAt) return false;
        const ms = DateTime.fromISO(t.scheduledAt, { zone: 'utc' }).toMillis();
        if (ms < startMs || ms > endMs) return false;
        if (platform !== 'all' && t.platform !== platform) return false;
        if (typeFilter !== 'all' && t.contentId?.type !== typeFilter) return false;
        return true;
      })
      .sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
  }, [mockTargets, range, platform, typeFilter]);

  const targetsByDay = useMemo(() => {
    const map = {};
    for (const t of targets) {
      if (!t.scheduledAt) continue;
      const iso = DateTime.fromISO(t.scheduledAt, { zone: 'utc' }).setZone(tz).toISODate();
      if (!map[iso]) map[iso] = [];
      map[iso].push(t);
    }
    return map;
  }, [targets, tz]);

  const days = useMemo(() => {
    const list = [];
    let d = range.start;
    while (d <= range.end) {
      list.push(d);
      d = d.plus({ days: 1 });
    }
    return list;
  }, [range]);

  const todayIso = DateTime.now().setZone(tz).toISODate();

  const periodLabel = useMemo(() => {
    if (view === 'month') return cursor.toFormat('MMMM yyyy');
    if (view === 'week') return `${range.start.toFormat('MMM d')} – ${range.end.toFormat('MMM d, yyyy')}`;
    return cursor.toFormat('cccc, MMM d, yyyy');
  }, [view, cursor, range]);

  const stepCursor = (direction) => {
    const delta = direction === 'next' ? 1 : -1;
    if (view === 'month') setCursor((c) => c.plus({ months: delta }));
    else if (view === 'week') setCursor((c) => c.plus({ weeks: delta }));
    else setCursor((c) => c.plus({ days: delta }));
  };

  const handleDropDay = (targetIso) => {
    if (!draggedTarget) return;
    const target = draggedTarget;
    setDraggedTarget(null);
    if (target.status === 'published') {
      toast.error('Cannot reschedule an already published post');
      return;
    }
    if (targetIso < todayIso) {
      toast.error('Cannot schedule in the past');
      return;
    }
    const origDt = DateTime.fromISO(target.scheduledAt, { zone: 'utc' }).setZone(tz);
    const nextDt = DateTime.fromISO(targetIso, { zone: tz }).set({
      hour: origDt.hour,
      minute: origDt.minute,
    });
    if (nextDt.toMillis() <= Date.now()) {
      toast.error('Cannot schedule in the past');
      return;
    }
    const nextUtcIso = nextDt.toUTC().toISO();
    setMockTargets((prev) =>
      prev.map((item) => (item._id === target._id ? { ...item, scheduledAt: nextUtcIso } : item))
    );
    toast.success('Post rescheduled');
  };

  const handleRetry = (targetId) => {
    setMockTargets((prev) =>
      prev.map((item) =>
        item._id === targetId
          ? { ...item, status: 'scheduled', lastError: null }
          : item
      )
    );
    setSelectedTarget(null);
    toast.success('Retry queued');
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <section className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Content Calendar</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            {periodLabel} • {targets.length} posts in view • Drag and drop scheduled posts across dates ({tz}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-surface-container-lowest border border-outline-variant">
            <button
              type="button"
              onClick={() => stepCursor('prev')}
              aria-label={`Previous ${view}`}
              className="p-1.5 rounded-full text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setCursor(DateTime.now().setZone(tz).startOf('day'))}
              className="px-3 py-1 rounded-full font-label text-label-md text-on-surface hover:bg-surface-container"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => stepCursor('next')}
              aria-label={`Next ${view}`}
              className="p-1.5 rounded-full text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="inline-flex p-1 rounded-full bg-surface-container-lowest border border-outline-variant">
            {['month', 'week', 'day'].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`px-4 py-1.5 rounded-full font-label text-label-md capitalize ${
                  view === v ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {v}
              </button>
            ))}
          </div>

          <Link
            to={`${workspaceHome}/studio`}
            className="inline-flex items-center gap-2 px-gutter-lg py-2.5 rounded-full bg-primary text-on-primary hover:bg-on-primary-container transition-colors shadow-sm"
          >
            <span className="font-label text-label-lg">+ Quick create</span>
          </Link>
        </div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-gutter-md rounded-xl bg-surface-container-lowest/80 backdrop-blur-xl border border-outline-variant px-gutter-lg py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-label text-label-md text-on-surface-variant mr-1">Platforms:</span>
          {PLATFORMS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPlatform(p)}
              className={`px-3 py-1 rounded-full font-label text-label-md capitalize ${
                platform === p
                  ? 'bg-secondary-container text-on-secondary-container'
                  : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {formatPlatformLabel(p)}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="font-label text-label-md text-on-surface-variant mr-1">Type:</span>
          {[
            { id: 'all', label: 'Social & Blog' },
            { id: 'article', label: 'Blog only' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTypeFilter(t.id)}
              className={`px-3 py-1 rounded-full font-label text-label-md ${
                typeFilter === t.id
                  ? 'bg-emerald-soft text-primary'
                  : 'bg-surface-container-low text-on-surface-variant'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </section>

      {view === 'month' ? (
        <section className="rounded-2xl bg-surface-container-lowest/85 backdrop-blur-xl border border-outline-variant shadow-sm overflow-x-auto">
          <div className="min-w-[900px]">
            <div className="grid grid-cols-7 border-b border-outline-variant bg-surface-container-low/70">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                <div key={d} className="px-4 py-3 font-label text-label-md text-on-surface-variant">{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 divide-x divide-y divide-outline-variant/60">
              {days.map((day) => {
                const iso = day.toISODate();
                const isToday = iso === todayIso;
                const isCurrentMonth = day.month === cursor.month && day.year === cursor.year;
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
                      handleDropDay(iso);
                    }}
                    className={`min-h-[144px] p-3 flex flex-col gap-2 transition-colors ${
                      isDragOver
                        ? 'bg-emerald-soft/70 ring-2 ring-inset ring-primary/50'
                        : isToday
                        ? 'bg-emerald-soft/50'
                        : isCurrentMonth
                        ? ''
                        : 'bg-surface-container-low/40 opacity-75'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setCursor(day);
                        setView('day');
                      }}
                      title={`Open ${day.toFormat('MMM d')} day view`}
                      className={`self-start font-label text-label-md tabular-nums hover:underline ${
                        isToday
                          ? 'px-2 py-0.5 rounded-full bg-surface-container-lowest text-on-surface border border-primary/40'
                          : 'text-on-surface-variant'
                      }`}
                    >
                      {day.day}{isToday ? ' Today' : ''}
                    </button>
                    {items.map((t) => {
                      const dt = DateTime.fromISO(t.scheduledAt, { zone: 'utc' }).setZone(tz);
                      return (
                        <button
                          key={t._id}
                          type="button"
                          draggable={t.status !== 'published'}
                          onDragStart={() => setDraggedTarget(t)}
                          onClick={() => setSelectedTarget(t)}
                          className="text-left rounded-lg bg-surface-container-lowest p-2 border border-outline-variant shadow-sm hover:border-primary/50 cursor-pointer"
                        >
                          <p className="font-label text-label-md text-on-surface truncate">
                            {t.contentId?.title || 'Untitled'}
                          </p>
                          <p className="font-label text-label-sm text-primary capitalize flex items-center justify-between gap-1">
                            <span className="truncate">{formatPlatformLabel(t.platform)} • {t.status.replace(/_/g, ' ')}</span>
                            <span className="font-mono text-[10px] text-on-surface-variant shrink-0">{dt.toFormat('h:mm a')}</span>
                          </p>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      ) : view === 'week' ? (
        <WeekView
          days={days}
          targetsByDay={targetsByDay}
          todayIso={todayIso}
          timezone={tz}
          onSelect={setSelectedTarget}
          onDropDay={handleDropDay}
          dragOverDay={dragOverDay}
          setDragOverDay={setDragOverDay}
          onDragStart={setDraggedTarget}
        />
      ) : (
        <DayView
          day={cursor}
          items={targetsByDay[cursor.toISODate()] || []}
          timezone={tz}
          onSelect={setSelectedTarget}
        />
      )}

      <CalendarDetailModal
        target={selectedTarget}
        timezone={tz}
        onClose={() => setSelectedTarget(null)}
        onRetry={handleRetry}
        retrying={false}
      />
    </div>
  );
}
