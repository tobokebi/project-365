"use client";

import { memo, useMemo, useState } from "react";
import {
  calculateHabitStreak,
  calculateLongestHabitStreak,
  isFlexibleWeeklyHabit,
  isHabitScheduledOn,
  localDateKey,
  parseLocalDay,
} from "@/lib/habits";
import { CATEGORIES, type Goal, type Habit } from "@/lib/workspace-types";

type Props = {
  goals: Pick<Goal, "id" | "title" | "category" | "done" | "createdAt" | "completedAt" | "archived">[];
  habits: Habit[];
  journal: { date: string }[];
  reviews: { date: string }[];
};

function scheduledDays(habit: Habit, from: Date, to: Date): number {
  if (isFlexibleWeeklyHabit(habit)) {
    const daysSpan = Math.max(1, Math.round((endOfLocalDay(to).getTime() - startOfLocalDay(from).getTime()) / (1000 * 60 * 60 * 24)));
    return Math.max(1, Math.round((daysSpan / 7) * (habit.weeklyTarget ?? 1)));
  }
  let count = 0;
  const cursor = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const end = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  while (cursor <= end) {
    if (isHabitScheduledOn(habit, cursor)) count += 1;
    cursor.setDate(cursor.getDate() + 1);
  }
  return count;
}

function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
}

function endOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
}

function DeeperAnalytics({ goals, habits, journal, reviews }: Props) {
  const [range, setRange] = useState<"12 weeks" | "12 months">("12 weeks");
  const todayKey = localDateKey();
  const now = useMemo(() => parseLocalDay(todayKey) ?? startOfLocalDay(new Date()), [todayKey]);

  const activeGoals = useMemo(() => goals.filter((goal) => !goal.archived), [goals]);
  const completed = useMemo(() => activeGoals.filter((goal) => goal.done).length, [activeGoals]);

  const categoryRows = useMemo(
    () =>
      CATEGORIES.map((category) => {
        const items = activeGoals.filter((goal) => goal.category === category);
        return {
          category,
          total: items.length,
          done: items.filter((goal) => goal.done).length,
        };
      }).sort((a, b) => b.total - a.total || CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category)),
    [activeGoals],
  );

  const allActivityDays = useMemo(() => {
    const timestamps: number[] = [];
    const push = (value: string) => {
      const day = parseLocalDay(value);
      if (day) timestamps.push(day.getTime());
    };
    habits.forEach((habit) => habit.logs.forEach(push));
    journal.forEach((entry) => push(entry.date));
    reviews.forEach((review) => push(review.date));
    goals.forEach((goal) => {
      if (goal.done && goal.completedAt) push(goal.completedAt);
    });
    return timestamps;
  }, [goals, habits, journal, reviews]);

  const trend = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => {
      let begin: Date;
      let end: Date;
      if (range === "12 weeks") {
        begin = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((11 - i) * 7 + 6));
        end = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (11 - i) * 7);
      } else {
        begin = new Date(now.getFullYear(), now.getMonth() - (11 - i), 1);
        end = new Date(now.getFullYear(), now.getMonth() - (10 - i), 0);
      }
      const beginMs = startOfLocalDay(begin).getTime();
      const endMs = endOfLocalDay(end).getTime();
      let count = 0;
      for (const ts of allActivityDays) {
        if (ts >= beginMs && ts <= endMs) count += 1;
      }
      return {
        label:
          range === "12 weeks"
            ? begin.toLocaleDateString(undefined, { month: "short", day: "numeric" })
            : begin.toLocaleDateString(undefined, { month: "short" }),
        count,
      };
    });
  }, [range, allActivityDays, now]);

  const maxTrend = useMemo(() => Math.max(1, ...trend.map((item) => item.count)), [trend]);

  const habitRows = useMemo(() => {
    const windowStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29);
    const endMs = endOfLocalDay(now).getTime();

    return habits
      .map((habit) => {
        const createdDay = parseLocalDay(habit.createdAt);
        const from = createdDay && createdDay > windowStart ? createdDay : windowStart;
        const fromMs = startOfLocalDay(from).getTime();
        const expected = scheduledDays(habit, from, now);
        const actual = habit.logs.filter((dateStr) => {
          const day = parseLocalDay(dateStr);
          if (!day) return false;
          const ms = day.getTime();
          return ms >= fromMs && ms <= endMs;
        }).length;

        const flexible = isFlexibleWeeklyHabit(habit);
        return {
          ...habit,
          flexible,
          expected,
          actual,
          rate: expected ? Math.min(100, Math.round((actual / expected) * 100)) : 0,
          streak: calculateHabitStreak(habit, now),
          bestStreak: calculateLongestHabitStreak(habit),
        };
      })
      .sort((a, b) => b.rate - a.rate);
  }, [habits, now]);

  return (
    <section id="analytics" className="surface mt-5 rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-[.14em] text-gold">The bigger picture</p>
          <h2 className="mt-1 font-serif text-2xl font-medium text-ink">Deeper analytics</h2>
          <p className="mt-1 text-xs text-muted">
            Patterns and consistency from the activity you&apos;ve recorded.
          </p>
        </div>
        <div className="flex rounded-xl border border-line p-1">
          {(["12 weeks", "12 months"] as const).map((value) => (
            <button
              key={value}
              onClick={() => setRange(value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                range === value ? "bg-[var(--accent-soft)] text-gold" : "text-muted hover:text-ink"
              }`}
            >
              {value}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="surface-soft rounded-xl p-4">
          <p className="text-xs text-muted">Active resolutions</p>
          <p className="mt-1.5 font-serif text-3xl text-ink">{activeGoals.length}</p>
        </div>
        <div className="surface-soft rounded-xl p-4">
          <p className="text-xs text-muted">Completion rate</p>
          <p className="mt-1.5 font-serif text-3xl text-ink">
            {activeGoals.length ? Math.round((completed / activeGoals.length) * 100) : 0}%
          </p>
        </div>
        <div className="surface-soft rounded-xl p-4">
          <p className="text-xs text-muted">Tracked habits</p>
          <p className="mt-1.5 font-serif text-3xl text-ink">{habits.length}</p>
        </div>
      </div>

      <div className="mt-6">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-ink">Activity trend</h3>
          <span className="text-xs text-muted">
            Recorded actions per {range === "12 weeks" ? "week" : "month"}
          </span>
        </div>
        <div className="mt-4 flex h-36 items-end gap-2">
          {trend.map((item, i) => (
            <div key={`${item.label}-${i}`} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
              <span className="text-[11px] text-muted">{item.count || ""}</span>
              <div
                title={`${item.label}: ${item.count} ${item.count === 1 ? "activity" : "activities"}`}
                className="w-full rounded-t-md bg-gold/85 transition-all"
                style={{ height: `${Math.max(item.count ? 6 : 2, (item.count / maxTrend) * 100)}%` }}
              />
              <span className="w-full truncate text-center text-[11px] text-muted">{item.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-7 grid gap-6 lg:grid-cols-2">
        <div>
          <h3 className="text-sm font-medium text-ink">Habit consistency · last 30 days</h3>
          {habitRows.length ? (
            <div className="mt-3 space-y-3.5">
              {habitRows.map((habit) => (
                <div key={habit.id}>
                  <div className="flex justify-between gap-3 text-xs">
                    <span className="truncate font-medium text-ink">{habit.name}</span>
                    <span className="shrink-0 text-gold">
                      {habit.rate}% ·{" "}
                      {habit.streak > 0
                        ? `${habit.streak} ${habit.flexible ? "wk" : "day"} streak`
                        : "Fresh start"}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--subtle-fill-hover)]">
                    <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${habit.rate}%` }} />
                  </div>
                  <p className="mt-1 text-[11px] text-muted">
                    {habit.actual} of {habit.expected} {habit.flexible ? "target" : "scheduled"} · Best: {habit.bestStreak}{" "}
                    {habit.flexible ? (habit.bestStreak === 1 ? "week" : "weeks") : "days"}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-xs text-muted">Add habits and log check-ins to see consistency.</p>
          )}
        </div>

        <div>
          <h3 className="text-sm font-medium text-ink">Resolution categories</h3>
          {categoryRows.length ? (
            <div className="mt-3 space-y-3.5">
              {categoryRows.map((row) => (
                <div key={row.category}>
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-ink">{row.category}</span>
                    <span className="text-muted">
                      {row.done}/{row.total} complete
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--subtle-fill-hover)]">
                    <div
                      className="h-full rounded-full bg-gold transition-all"
                      style={{ width: `${row.total ? (row.done / row.total) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-xs text-muted">Create resolutions to see category breakdowns.</p>
          )}
        </div>
      </div>

      <p className="mt-6 text-xs leading-5 text-muted">
        Analytics are calculated from your saved workspace. A missing check-in counts as missed only on scheduled days.
      </p>
    </section>
  );
}

export default memo(DeeperAnalytics);
