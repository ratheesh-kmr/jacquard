import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DateTime } from 'luxon';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ui/Toast';
import { LoadingState, ErrorState } from '../components/ui/States';
import { CalendarDetailModal } from '../components/calendar/CalendarDetailModal';
import { WeekView, DayView } from '../components/calendar/CalendarViews';

const PLATFORMS = ['all', 'instagram', 'linkedin', 'facebook', 'x', 'devto'];

export function CalendarPage() {
  const { user } = useAuth();
  const tz = user?.timezone || DateTime.local().zoneName;
  const toast = useToast();
  const qc = useQueryClient();

  const [view, setView] = useState('month');
  const [cursor, setCursor] = useState(() => DateTime.now().setZone(tz).startOf('day'));
  const [platform, setPlatform] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [selectedTarget, setSelectedTarget] = useState(null);
  const [draggedTarget, setDraggedTarget] = useState(null);
  const [dragOverDay, setDragOverDay] = useState(null);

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

  const { data, isLoading, error } = useQuery({
    queryKey: ['calendar', range.start.toISO(), range.end.toISO(), platform, typeFilter],
    queryFn: () =>
      api.get(
        `/calendar?from=${encodeURIComponent(range.start.toUTC().toISO())}&to=${encodeURIComponent(
          range.end.toUTC().toISO()
        )}&platform=${platform}&type=${typeFilter}`
      ),
  });

  const rescheduleMutation = useMutation({
    mutationFn: ({ targetId, scheduledAt }) =>
      api.patch(`/calendar/targets/${targetId}/reschedule`, { scheduledAt, timezone: tz }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['calendar'] });
      qc.invalidateQueries({ queryKey: ['dashboard-counts'] });
      toast.success('Post rescheduled');
    },
    onError: (err) => {
      qc.invalidateQueries({ queryKey: ['calendar'] });
      toast.error(err.message || 'Could not reschedule (rolled back)');
    },
  });

  const retryMutation = useMutation({
    mutationFn: (targetId) => api.post(`/calendar/targets/${targetId}/retry`, {}),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['calendar'] });
      qc.invalidateQueries({ queryKey: ['dashboard-counts'] });
      setSelectedTarget(null);
      toast.success('Retry queued');
    },
    onError: (err) => toast.error(err.message || 'Retry failed'),
  });

  const targets = data?.targets || [];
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

  const handleDropDay = (targetIso) => {
    if (!draggedTarget) return;
    const target = draggedTarget;
    setDraggedTarget(null);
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
    rescheduleMutation.mutate({ targetId: target._id, scheduledAt: nextDt.toISO() });
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <section className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Content Calendar</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            {cursor.toFormat('MMMM yyyy')} • Drag and drop scheduled posts across dates to reschedule ({tz}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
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
            to="/studio"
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
              {p === 'devto' ? 'DEV.to' : p}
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

      {isLoading ? (
        <LoadingState label="Loading calendar..." />
      ) : error ? (
        <ErrorState message={error.message} />
      ) : view === 'month' ? (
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
                    className={`min-h-[132px] p-3 flex flex-col gap-2 transition-colors ${
                      isDragOver
                        ? 'bg-emerald-soft/70 ring-2 ring-inset ring-primary/50'
                        : isToday
                        ? 'bg-emerald-soft/50'
                        : ''
                    }`}
                  >
                    <span
                      className={`font-label text-label-md tabular-nums ${
                        isToday
                          ? 'self-start px-2 py-0.5 rounded-full bg-surface-container-lowest text-on-surface border border-primary/40'
                          : 'text-on-surface-variant'
                      }`}
                    >
                      {day.day}{isToday ? ' Today' : ''}
                    </span>
                    {items.map((t) => (
                      <button
                        key={t._id}
                        type="button"
                        draggable={t.status !== 'published'}
                        onDragStart={() => setDraggedTarget(t)}
                        onClick={() => setSelectedTarget(t)}
                        className="text-left rounded-lg bg-surface-container-lowest p-2 border border-outline-variant shadow-sm hover:border-primary/50 cursor-grab"
                      >
                        <p className="font-label text-label-md text-on-surface truncate">
                          {t.contentId?.title || 'Untitled'}
                        </p>
                        <p className="font-label text-label-sm text-primary capitalize">
                          {t.platform} • {t.status}
                        </p>
                      </button>
                    ))}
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
        onRetry={(id) => retryMutation.mutate(id)}
        retrying={retryMutation.isPending}
      />
    </div>
  );
}
