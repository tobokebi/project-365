"use client";

import { memo, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { localDateKey, parseLocalDay } from "@/lib/habits";
import { WEEKDAY_LABELS } from "@/lib/workspace-types";

export type CalendarEvent = {
  id: string;
  date: string;
  title: string;
  kind: "Resolution" | "Habit" | "Journal" | "Review";
  detail?: string;
};

const kindStyles: Record<CalendarEvent["kind"], string> = {
  Resolution: "bg-[#b69862]",
  Habit: "bg-[#5a9e74]",
  Journal: "bg-[#638ea8]",
  Review: "bg-[#8d7fad]",
};

function CalendarTimeline({ events }: { events: CalendarEvent[] }) {
  const todayKey = localDateKey();
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(todayKey);

  const year = month.getFullYear();
  const monthIndex = month.getMonth();

  const cells = useMemo(() => {
    const firstDay = new Date(year, monthIndex, 1).getDay();
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    return Array.from({ length: Math.ceil((firstDay + daysInMonth) / 7) * 7 }, (_, index) => {
      const day = index - firstDay + 1;
      return day > 0 && day <= daysInMonth ? new Date(year, monthIndex, day) : null;
    });
  }, [year, monthIndex]);

  const { eventsByDate, monthCounts } = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    const counts = Array.from({ length: 12 }, () => 0);
    const yearPrefix = `${year}-`;

    for (const event of events) {
      const list = map.get(event.date);
      if (list) list.push(event);
      else map.set(event.date, [event]);

      if (event.date.startsWith(yearPrefix)) {
        const monthNum = Number(event.date.slice(5, 7));
        if (monthNum >= 1 && monthNum <= 12) counts[monthNum - 1] += 1;
      }
    }

    return { eventsByDate: map, monthCounts: counts };
  }, [events, year]);

  const selectedEvents = eventsByDate.get(selectedDate) ?? [];
  const monthEventCount = monthCounts[monthIndex] ?? 0;

  const selectedDayLabel = useMemo(() => {
    const parsed = parseLocalDay(selectedDate);
    if (!parsed) return selectedDate;
    return parsed.toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  }, [selectedDate]);

  function changeMonth(offset: number) {
    setMonth(new Date(year, monthIndex + offset, 1));
  }

  return (
    <section id="calendar" className="surface rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-[.14em] text-gold">Your year, in context</p>
          <h2 className="mt-1 font-serif text-2xl font-medium text-ink">Calendar &amp; timeline</h2>
          <p className="mt-1 text-xs text-muted">
            Resolutions, habit check-ins, journal entries and reviews in one place.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-line p-1">
          <button
            type="button"
            onClick={() => changeMonth(-1)}
            aria-label="Previous month"
            className="rounded-lg p-2 text-muted hover:bg-[var(--subtle-fill-hover)] hover:text-ink"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="min-w-32 text-center text-xs font-medium text-ink">
            {month.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
          </span>
          <button
            type="button"
            onClick={() => changeMonth(1)}
            aria-label="Next month"
            className="rounded-lg p-2 text-muted hover:bg-[var(--subtle-fill-hover)] hover:text-ink"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-4 gap-2 sm:grid-cols-6 xl:grid-cols-12">
        {monthCounts.map((count, index) => (
          <button
            type="button"
            key={index}
            onClick={() => setMonth(new Date(year, index, 1))}
            className={`rounded-xl border px-2.5 py-2 text-left transition ${
              index === monthIndex
                ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-gold"
                : "border-line text-muted hover:border-line-strong hover:text-ink"
            }`}
          >
            <span className="block text-[11px]">
              {new Date(year, index, 1).toLocaleDateString(undefined, { month: "short" })}
            </span>
            <span className="mt-0.5 block font-serif text-base font-medium">{count}</span>
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.15fr_.85fr]">
        <div>
          <div className="grid grid-cols-7 gap-1.5">
            {WEEKDAY_LABELS.map((day) => (
              <div key={day} className="py-2 text-center text-[11px] font-medium text-muted">
                {day}
              </div>
            ))}
            {cells.map((date, index) => {
              if (!date) {
                return (
                  <div
                    key={`blank-${index}`}
                    className="min-h-14 rounded-lg bg-[var(--subtle-fill)] opacity-50 sm:min-h-[76px]"
                  />
                );
              }
              const key = localDateKey(date);
              const dayEvents = eventsByDate.get(key) ?? [];
              const selected = selectedDate === key;
              const isToday = key === todayKey;
              return (
                <button
                  type="button"
                  key={key}
                  onClick={() => setSelectedDate(key)}
                  aria-pressed={selected}
                  className={`flex min-h-14 flex-col items-center rounded-xl border p-1.5 transition sm:min-h-[76px] ${
                    selected
                      ? "border-[var(--accent-line)] bg-[var(--accent-soft)]"
                      : "border-line bg-[var(--subtle-fill)] hover:border-line-strong"
                  }`}
                >
                  <span className={`text-xs ${isToday ? "font-bold text-gold" : "text-ink-soft"}`}>
                    {date.getDate()}
                  </span>
                  <span className="mt-auto flex min-h-2 flex-wrap justify-center gap-1 pt-2">
                    {dayEvents.slice(0, 4).map((event) => (
                      <span key={event.id} className={`h-1.5 w-1.5 rounded-full ${kindStyles[event.kind]}`} />
                    ))}
                  </span>
                  {dayEvents.length > 4 && (
                    <span className="text-[10px] text-muted">+{dayEvents.length - 4}</span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted">
            {(Object.keys(kindStyles) as CalendarEvent["kind"][]).map((kind) => (
              <span key={kind} className="inline-flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-full ${kindStyles[kind]}`} />
                {kind}
              </span>
            ))}
          </div>
        </div>

        <div className="surface-soft rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[.14em] text-muted">Selected day</p>
              <h3 className="mt-1 font-serif text-lg font-medium text-ink">{selectedDayLabel}</h3>
            </div>
            <CalendarDays size={18} className="text-gold" />
          </div>
          <div className="mt-4 space-y-2.5">
            {selectedEvents.length ? (
              selectedEvents.map((event) => (
                <article key={event.id} className="rounded-xl border border-line bg-panel p-3.5">
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${kindStyles[event.kind]}`} />
                    <span className="text-[11px] uppercase tracking-wide text-muted">{event.kind}</span>
                  </div>
                  <p className="mt-1.5 text-sm font-medium text-ink">{event.title}</p>
                  {event.detail && (
                    <p className="mt-1 text-xs leading-5 text-muted">{event.detail}</p>
                  )}
                </article>
              ))
            ) : (
              <p className="py-8 text-center text-xs text-muted">Nothing recorded on this date yet.</p>
            )}
          </div>
          <p className="mt-4 text-xs text-muted">
            {monthEventCount} recorded {monthEventCount === 1 ? "event" : "events"} this month
          </p>
        </div>
      </div>
    </section>
  );
}

export default memo(CalendarTimeline);
