export type HabitSchedule = {
  frequency: "Daily" | "Weekly";
  days: number[];
  weeklyTarget?: number;
  logs: string[];
  createdAt?: string;
};

/** Formats a Date as a local calendar date key (YYYY-MM-DD) without UTC conversion. */
export function localDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isValidDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

/** Parses a YYYY-MM-DD key or ISO timestamp into a local calendar Date at start of day. */
export function parseLocalDay(value: string): Date | null {
  if (!value) return null;
  const dateOnly = value.slice(0, 10);
  if (isValidDateKey(dateOnly) && value.length === 10) {
    const [year, month, day] = dateOnly.split("-").map(Number);
    return new Date(year, month - 1, day, 0, 0, 0, 0);
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), 0, 0, 0, 0);
}

/** Converts a YYYY-MM-DD key or ISO timestamp to a local YYYY-MM-DD date key. */
export function toLocalDateKey(value: string): string | null {
  const day = parseLocalDay(value);
  return day ? localDateKey(day) : null;
}

export function formatDisplayDate(value: string, emptyLabel = "No deadline"): string {
  const day = parseLocalDay(value);
  if (!day) return emptyLabel;
  return day.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function isFlexibleWeeklyHabit(
  habit: Pick<HabitSchedule, "frequency" | "weeklyTarget">,
): boolean {
  return habit.frequency === "Weekly" && typeof habit.weeklyTarget === "number" && habit.weeklyTarget >= 1;
}

export function isHabitScheduledOn(
  habit: Pick<HabitSchedule, "frequency" | "days" | "weeklyTarget">,
  date: Date = new Date(),
): boolean {
  if (habit.frequency === "Daily" || isFlexibleWeeklyHabit(habit)) return true;
  return habit.days.includes(date.getDay());
}

function getMondayStart(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const offset = d.getDay() === 0 ? -6 : 1 - d.getDay();
  d.setDate(d.getDate() + offset);
  return d;
}

/** Counts how many completed check-ins exist in the Monday–Sunday week containing `referenceDate`. */
export function countHabitCheckInsThisWeek(
  habit: Pick<HabitSchedule, "logs">,
  referenceDate: Date = new Date(),
): number {
  const completed = new Set(habit.logs.filter(isValidDateKey));
  const start = getMondayStart(referenceDate);
  let count = 0;
  for (let i = 0; i < 7; i += 1) {
    const cursor = new Date(start);
    cursor.setDate(start.getDate() + i);
    if (completed.has(localDateKey(cursor))) count += 1;
  }
  return count;
}

function habitStartDate(habit: HabitSchedule): Date | null {
  if (!habit.createdAt) return null;
  return parseLocalDay(habit.createdAt);
}

/**
 * Counts the active run:
 * - For daily or fixed-weekday habits: consecutive scheduled days completed (skipping unscheduled days).
 * - For flexible weekly habits (`weeklyTarget`): consecutive weeks meeting the target count.
 */
export function calculateHabitStreak(habit: HabitSchedule, today: Date = new Date()): number {
  const completed = new Set(habit.logs.filter(isValidDateKey));

  if (isFlexibleWeeklyHabit(habit)) {
    const target = Math.min(7, Math.max(1, habit.weeklyTarget ?? 1));
    let weekCursor = getMondayStart(today);
    const countWeek = (start: Date) => {
      let count = 0;
      for (let i = 0; i < 7; i += 1) {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        if (completed.has(localDateKey(d))) count += 1;
      }
      return count;
    };

    let streak = 0;
    if (countWeek(weekCursor) >= target) {
      streak += 1;
    }
    weekCursor = new Date(weekCursor);
    weekCursor.setDate(weekCursor.getDate() - 7);

    for (let w = 0; w < 520; w += 1) {
      if (countWeek(weekCursor) >= target) {
        streak += 1;
        weekCursor = new Date(weekCursor);
        weekCursor.setDate(weekCursor.getDate() - 7);
      } else {
        break;
      }
    }
    return streak;
  }

  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const start = habitStartDate(habit);

  if (isHabitScheduledOn(habit, cursor) && !completed.has(localDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streak = 0;
  for (let checkedDays = 0; checkedDays < 3660; checkedDays += 1) {
    if (start && cursor < start) break;
    if (isHabitScheduledOn(habit, cursor)) {
      if (!completed.has(localDateKey(cursor))) break;
      streak += 1;
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/** Returns the longest completed scheduled-day run (or weekly target run for flexible habits). */
export function calculateLongestHabitStreak(habit: HabitSchedule): number {
  const completed = [...new Set(habit.logs.filter(isValidDateKey))].sort();
  if (!completed.length) return 0;
  const logged = new Set(completed);
  const first = parseLocalDay(completed[0]);
  const last = parseLocalDay(completed[completed.length - 1]);
  if (!first || !last) return 0;

  if (isFlexibleWeeklyHabit(habit)) {
    const target = Math.min(7, Math.max(1, habit.weeklyTarget ?? 1));
    let weekCursor = getMondayStart(first);
    const lastWeek = getMondayStart(last);
    let best = 0;
    let current = 0;

    while (weekCursor <= lastWeek) {
      let count = 0;
      for (let i = 0; i < 7; i += 1) {
        const d = new Date(weekCursor);
        d.setDate(weekCursor.getDate() + i);
        if (logged.has(localDateKey(d))) count += 1;
      }
      if (count >= target) {
        current += 1;
        best = Math.max(best, current);
      } else {
        current = 0;
      }
      weekCursor = new Date(weekCursor);
      weekCursor.setDate(weekCursor.getDate() + 7);
    }
    return best;
  }

  const start = habitStartDate(habit);
  let best = 0;
  let current = 0;

  for (let cursor = new Date(first); cursor <= last; cursor.setDate(cursor.getDate() + 1)) {
    if (start && cursor < start) continue;
    if (!isHabitScheduledOn(habit, cursor)) continue;
    if (logged.has(localDateKey(cursor))) {
      current += 1;
      best = Math.max(best, current);
    } else {
      current = 0;
    }
  }
  return best;
}
