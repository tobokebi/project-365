"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Flame, Plus, Target, TrendingUp } from "lucide-react";
import ActivityHeatmap from "@/components/activity-heatmap";
import DeeperAnalytics from "@/components/deeper-analytics";
import { CATEGORY_ITEMS } from "@/components/workspace/category-meta";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import {
  calculateHabitStreak,
  countHabitCheckInsThisWeek,
  isFlexibleWeeklyHabit,
  isHabitScheduledOn,
  localDateKey,
  toLocalDateKey,
} from "@/lib/habits";

function getGreeting(name: string): string {
  const hour = new Date().getHours();
  const base = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const firstName = name.trim().split(/\s+/)[0];
  return firstName ? `${base}, ${firstName}.` : `${base}.`;
}

function Stat({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string;
  value: string;
  detail: string;
  icon: typeof Target;
}) {
  return (
    <div className="surface rounded-2xl p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted">{label}</span>
        <Icon size={17} className="text-gold" />
      </div>
      <p className="mt-3 font-serif text-3xl font-medium text-ink">{value}</p>
      <p className="mt-1 text-xs text-muted">{detail}</p>
    </div>
  );
}

export default function DashboardView() {
  const router = useRouter();
  const {
    user,
    goals,
    habits,
    journal,
    reviews,
    categoryFilter,
    setCategoryFilter,
    openCreateResolution,
    toggleHabitDate,
  } = useWorkspace();

  const displayName = String(user.user_metadata?.full_name ?? user.user_metadata?.name ?? "");
  const todayKey = localDateKey();

  // Exclude archived resolutions from dashboard overview metrics.
  const activeSet = useMemo(() => goals.filter((goal) => !goal.archived), [goals]);
  const completed = useMemo(() => activeSet.filter((goal) => goal.done).length, [activeSet]);
  const active = activeSet.length - completed;
  const progress = activeSet.length ? Math.round((completed / activeSet.length) * 100) : 0;

  const todaysHabits = useMemo(
    () => habits.filter((habit) => isHabitScheduledOn(habit)),
    [habits],
  );
  const goalTitleById = useMemo(() => new Map(goals.map((goal) => [goal.id, goal.title])), [goals]);
  const completedTodayCount = useMemo(
    () => todaysHabits.filter((habit) => habit.logs.includes(todayKey)).length,
    [todaysHabits, todayKey],
  );
  const habitsRemaining = todaysHabits.length - completedTodayCount;

  const dueThisWeek = useMemo(() => {
    const end = new Date();
    end.setDate(end.getDate() + 7);
    const endKey = localDateKey(end);
    return activeSet.filter(
      (goal) => !goal.done && goal.due && goal.due >= todayKey && goal.due <= endKey,
    ).length;
  }, [activeSet, todayKey]);

  const activityDays = useMemo(() => {
    const counts = new Map<string, number>();
    const add = (date: string) => {
      const key = toLocalDateKey(date);
      if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
    };
    goals.forEach((goal) => {
      if (goal.done && goal.completedAt) add(goal.completedAt);
    });
    habits.forEach((habit) => habit.logs.forEach(add));
    journal.forEach((entry) => add(entry.date));
    reviews.forEach((review) => add(review.date));
    return Array.from(counts, ([date, count]) => ({ date, count }));
  }, [goals, habits, journal, reviews]);

  const summaryLine = (() => {
    const parts: string[] = [];
    if (todaysHabits.length > 0) {
      parts.push(
        habitsRemaining === 0
          ? "Every habit for today is done"
          : `${habitsRemaining} ${habitsRemaining === 1 ? "habit" : "habits"} left today`,
      );
    }
    if (dueThisWeek > 0) {
      parts.push(`${dueThisWeek} ${dueThisWeek === 1 ? "resolution" : "resolutions"} due this week`);
    }
    if (!parts.length) {
      return "Make room for what matters — one calm decision at a time.";
    }
    return `${parts.join(" · ")}.`;
  })();

  return (
    <>
      <div className="mt-9 flex flex-col justify-between gap-6 border-b border-line pb-8 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium uppercase tracking-[.16em] text-gold">
            {new Date().getFullYear()} · Daily overview
          </p>
          <h1 className="mt-2.5 font-serif text-4xl font-medium tracking-[-0.025em] text-ink sm:text-5xl">
            {getGreeting(displayName)}
          </h1>
          <p className="mt-3 max-w-[58ch] text-sm leading-7 text-muted">{summaryLine}</p>
        </div>
        <button
          onClick={openCreateResolution}
          className="btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm shadow-glow"
        >
          <Plus size={17} /> New resolution
        </button>
      </div>

      {/* One-tap daily habits right on the dashboard */}
      <section className="surface mt-6 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-[.14em] text-gold">Today&apos;s rhythm</p>
            <h2 className="mt-1 font-serif text-2xl font-medium text-ink">
              {todaysHabits.length === 0
                ? "Build a quiet daily rhythm"
                : habitsRemaining === 0
                  ? "All caught up for today"
                  : `${completedTodayCount} of ${todaysHabits.length} checked in`}
            </h2>
          </div>
          <Link
            href="/habits"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-gold hover:underline"
          >
            Manage habits <ArrowRight size={13} />
          </Link>
        </div>

        {todaysHabits.length > 0 ? (
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {todaysHabits.map((habit) => {
              const checked = habit.logs.includes(todayKey);
              const flexible = isFlexibleWeeklyHabit(habit);
              const streak = calculateHabitStreak(habit);
              const weekDone = flexible ? countHabitCheckInsThisWeek(habit) : 0;
              const linkedTitle = habit.goalId ? goalTitleById.get(habit.goalId) : undefined;
              const subtitle = flexible
                ? `${weekDone}/${habit.weeklyTarget} this week`
                : streak > 0
                  ? `${streak} day streak`
                  : "Fresh start";
              return (
                <button
                  key={habit.id}
                  type="button"
                  onClick={() => toggleHabitDate(habit.id, todayKey)}
                  aria-pressed={checked}
                  className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition ${
                    checked
                      ? "border-[var(--accent-line)] bg-[var(--accent-soft)]"
                      : "border-line bg-[var(--subtle-fill)] hover:border-line-strong hover:bg-[var(--subtle-fill-hover)]"
                  }`}
                >
                  <span
                    className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border transition ${
                      checked
                        ? "border-emerald-500 bg-emerald-500 text-white"
                        : "border-line-strong text-transparent"
                    }`}
                  >
                    <Check size={13} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className={`block truncate text-sm font-medium ${
                        checked ? "text-muted line-through" : "text-ink"
                      }`}
                    >
                      {habit.name}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-muted">
                      {subtitle}
                      {linkedTitle ? ` · ${linkedTitle}` : ""}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="mt-3 text-sm leading-6 text-muted">
            Add one small daily habit—like reading 15 minutes or taking a short walk—and check it off right here each day.
          </p>
        )}
      </section>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Total resolutions"
          value={String(activeSet.length).padStart(2, "0")}
          detail="Excluding archived"
          icon={Target}
        />
        <Stat
          label="Completed"
          value={String(completed).padStart(2, "0")}
          detail="Every win counts"
          icon={Check}
        />
        <Stat
          label="In progress"
          value={String(active).padStart(2, "0")}
          detail="One step at a time"
          icon={TrendingUp}
        />
        <Stat
          label="Completion rate"
          value={`${progress}%`}
          detail="Active resolutions"
          icon={Flame}
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <section className="surface rounded-2xl p-5 sm:p-6">
          <p className="text-xs font-medium uppercase tracking-[.14em] text-gold">At a glance</p>
          <h2 className="mt-1.5 font-serif text-2xl font-medium text-ink">Resolution progress</h2>
          <div className="mt-6 flex items-end justify-between">
            <div>
              <span className="font-serif text-4xl font-medium text-ink">{progress}%</span>
              <p className="mt-1 text-xs text-muted">
                {completed} of {activeSet.length} resolutions completed
              </p>
            </div>
            <Link href="/resolutions" className="text-xs font-medium text-gold hover:underline">
              View plan ↗
            </Link>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-[var(--subtle-fill-hover)]">
            <div
              className="h-full rounded-full bg-gold transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {CATEGORY_ITEMS.slice(0, 4).map(({ name }) => (
              <div key={name} className="surface-soft rounded-xl p-3">
                <p className="text-xs text-muted">{name}</p>
                <p className="mt-1 font-serif text-xl text-ink">
                  {String(activeSet.filter((goal) => goal.category === name).length).padStart(2, "0")}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="surface rounded-2xl p-5 sm:p-6">
          <p className="text-xs font-medium uppercase tracking-[.14em] text-gold">A gentle reminder</p>
          <h2 className="mt-1.5 font-serif text-2xl font-medium text-ink">Your year, your pace</h2>
          <p className="mt-4 text-sm leading-6 text-ink-soft">
            Build a year that reflects what matters — not just what feels urgent.
          </p>
          <div className="mt-5 space-y-4">
            {[
              ["Be consistent", "Show up, even when progress feels quiet."],
              ["Stay curious", "Keep learning and asking better questions."],
              ["Protect your peace", "Make room for the people and rest that matter."],
            ].map(([heading, copy]) => (
              <div key={heading} className="flex gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                <div>
                  <p className="text-sm font-medium text-ink">{heading}</p>
                  <p className="mt-0.5 text-xs leading-5 text-muted">{copy}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="mt-6">
        <div className="mb-4">
          <p className="text-xs font-medium uppercase tracking-[.14em] text-muted">Life areas</p>
          <h2 className="mt-1 font-serif text-2xl font-medium text-ink">Eight dimensions of growth</h2>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {CATEGORY_ITEMS.map(({ name, icon: Icon, tint }) => {
            const count = activeSet.filter((goal) => goal.category === name).length;
            return (
              <button
                key={name}
                onClick={() => {
                  setCategoryFilter(categoryFilter === name ? "All" : name);
                  router.push("/resolutions");
                }}
                className={`surface rounded-xl p-4 text-left transition hover:border-line-strong ${
                  categoryFilter === name ? "border-[var(--accent-line)] bg-[var(--accent-soft)]" : ""
                }`}
              >
                <div className="flex items-center justify-between">
                  <Icon size={18} className={tint} />
                  <span className="text-xs text-muted">
                    {count} {count === 1 ? "goal" : "goals"}
                  </span>
                </div>
                <p className="mt-3.5 text-sm font-medium text-ink">{name}</p>
                <div className="mt-3 h-1 rounded-full bg-[var(--subtle-fill-hover)]">
                  <div
                    className="h-1 rounded-full bg-gold/80 transition-all"
                    style={{ width: activeSet.length ? `${(count / activeSet.length) * 100}%` : "0%" }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <ActivityHeatmap days={activityDays} />
      <DeeperAnalytics goals={goals} habits={habits} journal={journal} reviews={reviews} />
    </>
  );
}
