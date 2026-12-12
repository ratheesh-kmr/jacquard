import { CALENDAR_EVENTS } from '../mocks/calendarMock';
import { Card } from '../components/ui/Card';
import { StatusBadge } from '../components/ui/StatusBadge';

export function CalendarPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-headline-lg">Content Calendar</h1>
        <p className="text-body-md text-on-surface-variant">Scheduled and approved posts across your channels.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {CALENDAR_EVENTS.map((ev) => (
          <Card key={ev.id} className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-mono-sm text-on-surface-variant">{ev.day} · {ev.time}</span>
              <StatusBadge status={ev.status} />
            </div>
            <h3 className="font-medium text-on-surface">{ev.title}</h3>
            <span className="inline-block rounded-full bg-surface-container px-2.5 py-0.5 text-label-sm text-on-surface-variant">
              {ev.platform}
            </span>
          </Card>
        ))}
      </div>
    </div>
  );
}
