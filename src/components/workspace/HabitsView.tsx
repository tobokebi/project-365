"use client";

import { FormEvent, useMemo, useState } from "react";
import { Check, Flame, Link2, Pencil, Trash2, X } from "lucide-react";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import {
  calculateHabitStreak,
  countHabitCheckInsThisWeek,
  isFlexibleWeeklyHabit,
  isHabitScheduledOn,
  localDateKey,
} from "@/lib/habits";
import { WEEKDAY_LABELS, type Habit } from "@/lib/workspace-types";

const STARTER_HABITS = [
  { name: "Read for 15 minutes", frequency: "Daily" as const, days: [0, 1, 2, 3, 4, 5, 6] },
  { name: "Walk outside", frequency: "Weekly" as const, days: [0, 1, 2, 3, 4, 5, 6], weeklyTarget: 3 },
  { name: "Write 3 lines before sleep", frequency: "Daily" as const, days: [0, 1, 2, 3, 4, 5, 6] },
];

export default function HabitsView() {
  const { goals, habits, addHabit, renameHabit, deleteHabit, toggleHabitDate } = useWorkspace();
  const [habitName, setHabitName] = useState("");
  const [habitFrequency, setHabitFrequency] = useState<"Daily" | "Weekly">("Daily");
  const [weeklyMode, setWeeklyMode] = useState<"flexible" | "days">("flexible");
  const [weeklyTarget, setWeeklyTarget] = useState(3);
  const [habitDays, setHabitDays] = useState<number[]>([1, 3, 5]);
  const [linkedGoalId, setLinkedGoalId] = useState("");
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  const activeGoals = useMemo(() => goals.filter((goal) => !goal.archived && !goal.done), [goals]);
  const goalTitleById = useMemo(() => new Map(goals.map((goal) => [goal.id, goal.title])), [goals]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const options = {
      ...(habitFrequency === "Weekly" && weeklyMode === "flexible" ? { weeklyTarget } : {}),
      ...(linkedGoalId ? { goalId: linkedGoalId } : {}),
    };
    if (addHabit(habitName, habitFrequency, habitDays, options)) {
      setHabitName("");
      setLinkedGoalId("");
    }
  }

  function startRename(habit: Habit) {
    setEditingHabitId(habit.id);
    setEditingName(habit.name);
  }

  function commitRename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (editingHabitId && editingName.trim()) {
      renameHabit(editingHabitId, editingName);
    }
    setEditingHabitId(null);
    setEditingName("");
  }

  const today = localDateKey();

  return (
    <section id="habits" className="surface rounded-2xl p-5 sm:p-6">
      <p className="text-xs font-medium uppercase tracking-[.14em] text-gold">Consistency builder</p>
      <h2 className="mt-1 font-serif text-2xl font-medium text-ink">Your habits</h2>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            required
            maxLength={80}
            value={habitName}
            onChange={(event) => setHabitName(event.target.value)}
            placeholder="e.g. Read for 20 minutes"
            className="field min-w-0 flex-1 rounded-xl px-4 py-3 text-sm"
          />
          <select
            aria-label="Habit frequency"
            value={habitFrequency}
            onChange={(event) => setHabitFrequency(event.target.value as "Daily" | "Weekly")}
            className="field-solid rounded-xl px-3.5 py-3 text-sm"
          >
            <option value="Daily">Daily</option>
            <option value="Weekly">Weekly</option>
          </select>
          <button className="btn-primary rounded-xl px-5 py-3 text-sm">Add habit</button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {habitFrequency === "Weekly" && (
            <div className="flex rounded-xl border border-line p-1 text-xs">
              <button
                type="button"
                onClick={() => setWeeklyMode("flexible")}
                className={`rounded-lg px-3 py-1.5 font-medium ${
                  weeklyMode === "flexible" ? "bg-[var(--accent-soft)] text-gold" : "text-muted hover:text-ink"
                }`}
              >
                Any days / week
              </button>
              <button
                type="button"
                onClick={() => setWeeklyMode("days")}
                className={`rounded-lg px-3 py-1.5 font-medium ${
                  weeklyMode === "days" ? "bg-[var(--accent-soft)] text-gold" : "text-muted hover:text-ink"
                }`}
              >
                Specific days
              </button>
            </div>
          )}

          {activeGoals.length > 0 && (
            <label className="flex items-center gap-2 text-xs text-muted">
              <Link2 size={13} className="text-gold" />
              <select
                aria-label="Link to resolution"
                value={linkedGoalId}
                onChange={(event) => setLinkedGoalId(event.target.value)}
                className="field-solid max-w-[240px] rounded-xl px-3 py-1.5 text-xs"
              >
                <option value="">Optional: link to a resolution</option>
                {activeGoals.map((goal) => (
                  <option key={goal.id} value={goal.id}>
                    {goal.title}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {habitFrequency === "Weekly" && weeklyMode === "flexible" && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <span>Target:</span>
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setWeeklyTarget(n)}
                className={`h-8 w-8 rounded-lg border text-xs font-medium ${
                  weeklyTarget === n
                    ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-gold"
                    : "border-line text-muted hover:text-ink"
                }`}
              >
                {n}
              </button>
            ))}
            <span>{weeklyTarget === 1 ? "time per week" : "times per week"} (any days)</span>
          </div>
        )}

        {habitFrequency === "Weekly" && weeklyMode === "days" && (
          <div className="flex flex-wrap gap-2">
            {WEEKDAY_LABELS.map((day, index) => (
              <button
                type="button"
                key={day}
                onClick={() =>
                  setHabitDays((ds) =>
                    ds.includes(index) ? ds.filter((d) => d !== index) : [...ds, index],
                  )
                }
                className={`rounded-lg border px-3 py-2 text-xs font-medium ${
                  habitDays.includes(index)
                    ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-gold"
                    : "border-line text-muted hover:text-ink"
                }`}
              >
                {day}
              </button>
            ))}
          </div>
        )}
      </form>

      <div className="mt-5 divide-y divide-line">
        {habits.length ? (
          habits.map((habit) => {
            const checked = habit.logs.includes(today);
            const flexible = isFlexibleWeeklyHabit(habit);
            const scheduled = isHabitScheduledOn(habit);
            const streak = calculateHabitStreak(habit);
            const weekDone = flexible ? countHabitCheckInsThisWeek(habit) : 0;
            const linkedTitle = habit.goalId ? goalTitleById.get(habit.goalId) : undefined;
            const isEditing = editingHabitId === habit.id;

            return (
              <div key={habit.id} className="flex flex-wrap items-center gap-3.5 py-4">
                <button
                  onClick={() => toggleHabitDate(habit.id, today)}
                  disabled={!scheduled}
                  aria-label={
                    checked
                      ? "Undo today's check-in"
                      : scheduled
                        ? "Check in today"
                        : "Not scheduled today"
                  }
                  title={
                    !scheduled
                      ? "Not scheduled today"
                      : checked
                        ? "Undo today's check-in"
                        : "Check in today"
                  }
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border disabled:cursor-not-allowed disabled:opacity-30 ${
                    checked
                      ? "border-emerald-500 bg-emerald-500 text-white"
                      : "border-line-strong text-transparent hover:border-gold"
                  }`}
                >
                  <Check size={14} />
                </button>

                <div className="min-w-0 flex-1">
                  {isEditing ? (
                    <form onSubmit={commitRename} className="flex items-center gap-2">
                      <input
                        autoFocus
                        maxLength={80}
                        value={editingName}
                        onChange={(event) => setEditingName(event.target.value)}
                        aria-label="Edit habit name"
                        className="field min-w-0 flex-1 rounded-lg px-3 py-1.5 text-sm"
                      />
                      <button type="submit" className="btn-primary rounded-lg px-3 py-1.5 text-xs">
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingHabitId(null)}
                        aria-label="Cancel rename"
                        className="p-1.5 text-muted hover:text-ink"
                      >
                        <X size={14} />
                      </button>
                    </form>
                  ) : (
                    <p className="text-sm font-medium text-ink">{habit.name}</p>
                  )}

                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                    <span>
                      {habit.frequency === "Daily"
                        ? "Every day"
                        : flexible
                          ? `${habit.weeklyTarget}× / week · ${weekDone}/${habit.weeklyTarget} this week`
                          : habit.days.map((d) => WEEKDAY_LABELS[d]).join(", ")}
                      {!scheduled ? " · Rest day today" : ""}
                    </span>
                    {linkedTitle && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-line bg-[var(--subtle-fill)] px-2 py-0.5 text-[11px] text-ink-soft">
                        <Link2 size={10} className="text-gold" /> {linkedTitle}
                      </span>
                    )}
                  </p>

                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {Array.from({ length: 7 }, (_, offset) => {
                      const date = new Date();
                      date.setDate(date.getDate() - (6 - offset));
                      const key = localDateKey(date);
                      const isToday = key === today;
                      const done = habit.logs.includes(key);
                      const day = WEEKDAY_LABELS[date.getDay()].slice(0, 1);
                      const dayScheduled = isHabitScheduledOn(habit, date);
                      return (
                        <button
                          type="button"
                          key={key}
                          disabled={!dayScheduled}
                          onClick={() => toggleHabitDate(habit.id, key)}
                          title={`${key}${isToday ? " (today)" : ""}: ${!dayScheduled ? "rest day" : done ? "completed" : "not completed"}`}
                          aria-label={`${done ? "Undo" : "Log"} ${habit.name} for ${key}`}
                          className={`grid h-7 w-7 place-items-center rounded-lg border text-[11px] font-medium disabled:cursor-not-allowed disabled:opacity-25 ${
                            done
                              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-500"
                              : "border-line text-muted hover:border-gold"
                          } ${isToday ? "ring-2 ring-gold/70 ring-offset-1 ring-offset-panel" : ""}`}
                        >
                          {done ? "✓" : day}
                        </button>
                      );
                    })}
                    <span className="ml-1 text-[11px] text-muted">Last 7 days</span>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1 text-xs font-medium text-gold">
                  {streak > 0 ? (
                    <>
                      <Flame size={14} /> {streak} {flexible ? (streak === 1 ? "week" : "weeks") : "day streak"}
                    </>
                  ) : (
                    <span className="font-normal text-muted">Fresh start</span>
                  )}
                </span>
                <button
                  onClick={() => startRename(habit)}
                  aria-label={`Rename ${habit.name}`}
                  title="Rename habit"
                  className="rounded-lg p-2 text-muted hover:bg-[var(--subtle-fill-hover)] hover:text-gold"
                >
                  <Pencil size={14} />
                </button>
                <button
                  onClick={() => deleteHabit(habit.id)}
                  aria-label={`Delete ${habit.name}`}
                  title="Delete (can undo)"
                  className="rounded-lg p-2 text-muted hover:bg-rose-500/10 hover:text-rose-400"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            );
          })
        ) : (
          <div className="py-10 text-center">
            <p className="font-serif text-xl font-medium text-ink">Start ridiculously small</p>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-6 text-muted">
              A weekly habit can be as gentle as 2 or 3 days a week—any days that fit. Pick one below or write your own above.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {STARTER_HABITS.map((starter) => (
                <button
                  key={starter.name}
                  type="button"
                  onClick={() =>
                    addHabit(
                      starter.name,
                      starter.frequency,
                      starter.days,
                      "weeklyTarget" in starter ? { weeklyTarget: starter.weeklyTarget } : undefined,
                    )
                  }
                  className="btn-quiet rounded-full px-3.5 py-2 text-xs"
                >
                  + {starter.name}
                  {"weeklyTarget" in starter ? ` (${starter.weeklyTarget}×/wk)` : ""}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
