"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";

export type CalendarEvent = {
  id: string;
  date: string;
  title: string;
  kind: "Resolution" | "Habit" | "Journal" | "Review";
  detail?: string;
};

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const kindStyles: Record<CalendarEvent["kind"], string> = {
  Resolution: "bg-amber-300",
  Habit: "bg-emerald-400",
  Journal: "bg-sky-400",
  Review: "bg-violet-400",
};

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export default function CalendarTimeline({ events }: { events: CalendarEvent[] }) {
  const today = new Date();
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(dateKey(today));
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstDay = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((firstDay + daysInMonth) / 7) * 7 }, (_, index) => {
    const day = index - firstDay + 1;
    return day > 0 && day <= daysInMonth ? new Date(year, monthIndex, day) : null;
  });
  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    events.forEach((event) => map.set(event.date, [...(map.get(event.date) ?? []), event]));
    return map;
  }, [events]);
  const selectedEvents = eventsByDate.get(selectedDate) ?? [];
  const monthEvents = events.filter((event) => event.date.startsWith(`${year}-${String(monthIndex + 1).padStart(2, "0")}`));
  const monthCounts = Array.from({ length: 12 }, (_, index) => events.filter((event) => event.date.startsWith(`${year}-${String(index + 1).padStart(2, "0")}`)).length);

  function changeMonth(offset: number) {
    setMonth(new Date(year, monthIndex + offset, 1));
  }

  return (
    <section id="calendar" className="surface mt-5 rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-xs text-muted">YOUR YEAR, IN CONTEXT</p><h2 className="mt-1 text-lg font-semibold">Calendar & yearly timeline</h2><p className="mt-1 text-xs text-muted">Resolutions, habit check-ins, journal entries and reviews in one place.</p></div>
        <div className="flex items-center gap-2 rounded-xl border border-white/10 p-1">
          <button type="button" onClick={() => changeMonth(-1)} aria-label="Previous month" className="rounded-lg p-2 text-muted hover:bg-white/[.06]"><ChevronLeft size={16}/></button>
          <span className="min-w-32 text-center text-xs font-medium">{month.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</span>
          <button type="button" onClick={() => changeMonth(1)} aria-label="Next month" className="rounded-lg p-2 text-muted hover:bg-white/[.06]"><ChevronRight size={16}/></button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-4 gap-2 sm:grid-cols-6 xl:grid-cols-12">
        {monthCounts.map((count, index) => <button type="button" key={index} onClick={() => setMonth(new Date(year, index, 1))} className={`rounded-lg border px-2 py-2 text-left transition ${index === monthIndex ? "border-gold/40 bg-gold/[.08] text-gold" : "border-white/[.07] text-muted hover:border-white/20"}`}><span className="block text-[10px]">{new Date(year, index, 1).toLocaleDateString(undefined, { month: "short" })}</span><span className="mt-1 block text-sm font-semibold">{count}</span><span className="text-[9px]">events</span></button>)}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.15fr_.85fr]">
        <div>
          <div className="grid grid-cols-7 gap-1.5">
            {weekdays.map((day) => <div key={day} className="py-2 text-center text-[10px] text-muted">{day}</div>)}
            {cells.map((date, index) => {
              if (!date) return <div key={`blank-${index}`} className="min-h-14 rounded-lg bg-white/[.012] sm:min-h-[76px]" />;
              const key = dateKey(date);
              const dayEvents = eventsByDate.get(key) ?? [];
              const selected = selectedDate === key;
              const isToday = key === dateKey(today);
              return <button type="button" key={key} onClick={() => setSelectedDate(key)} aria-pressed={selected} className={`flex min-h-14 flex-col items-center rounded-lg border p-1.5 transition sm:min-h-[76px] ${selected ? "border-gold/50 bg-gold/[.09]" : "border-white/[.06] bg-white/[.015] hover:border-white/20"}`}>
                <span className={`text-xs ${isToday ? "font-bold text-gold" : "text-[#d5d1c8]"}`}>{date.getDate()}</span>
                <span className="mt-auto flex min-h-2 flex-wrap justify-center gap-1 pt-2">{dayEvents.slice(0, 4).map((event) => <span key={event.id} className={`h-1.5 w-1.5 rounded-full ${kindStyles[event.kind]}`} />)}</span>
                {dayEvents.length > 4 && <span className="text-[8px] text-muted">+{dayEvents.length - 4}</span>}
              </button>;
            })}
          </div>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[10px] text-muted">{(Object.keys(kindStyles) as CalendarEvent["kind"][]).map((kind) => <span key={kind} className="inline-flex items-center gap-1.5"><span className={`h-2 w-2 rounded-full ${kindStyles[kind]}`}/>{kind}</span>)}</div>
        </div>

        <div className="rounded-xl border border-white/[.07] bg-black/10 p-4">
          <div className="flex items-center justify-between gap-2"><div><p className="text-[10px] uppercase tracking-[.16em] text-muted">Selected day</p><h3 className="mt-1 text-sm font-semibold">{new Date(selectedDate + "T00:00:00").toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</h3></div><CalendarDays size={18} className="text-gold"/></div>
          <div className="mt-4 space-y-2">
            {selectedEvents.length ? selectedEvents.map((event) => <article key={event.id} className="rounded-lg border border-white/[.06] bg-white/[.025] p-3"><div className="flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${kindStyles[event.kind]}`}/><span className="text-[9px] uppercase tracking-wide text-muted">{event.kind}</span></div><p className="mt-1.5 text-xs font-medium">{event.title}</p>{event.detail && <p className="mt-1 text-[10px] leading-5 text-muted">{event.detail}</p>}</article>) : <p className="py-8 text-center text-xs text-muted">Nothing recorded on this date yet.</p>}
          </div>
          <p className="mt-3 text-[10px] text-muted">{monthEvents.length} recorded {monthEvents.length === 1 ? "event" : "events"} this month</p>
        </div>
      </div>
    </section>
  );
}
