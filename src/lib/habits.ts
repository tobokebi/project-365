export type HabitSchedule = {
  frequency: "Daily" | "Weekly";
  days: number[];
  logs: string[];
  createdAt?: string;
};

export function localDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return \`\${year}-\${month}-\${day}\`;
}

function isValidDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function isHabitScheduledOn(habit: Pick<HabitSchedule, "frequency" | "days">, date: Date = new Date()): boolean {
  return habit.frequency === "Daily" || habit.days.includes(date.getDay());
}

function habitStartDate(habit: HabitSchedule): Date | null {
  if (!habit.createdAt) return null;
  const created = new Date(habit.createdAt);
  if (Number.isNaN(created.getTime())) return null;
  return new Date(created.getFullYear(), created.getMonth(), created.getDate());
}

/** Counts the active run, skipping days on which a weekly habit is not scheduled. */
export function calculateHabitStreak(habit: HabitSchedule, today: Date = new Date()): number {
  const completed = new Set(habit.logs.filter(isValidDateKey));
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

/** Returns the longest completed scheduled-day run found in the habit's logs. */
export function calculateLongestHabitStreak(habit: HabitSchedule): number {
  const completed = [...new Set(habit.logs.filter(isValidDateKey))].sort();
  if (!completed.length) return 0;
  const logged = new Set(completed);
  const start = habitStartDate(habit);
  const first = new Date(\`\${completed[0]}T00:00:00\`);
  const last = new Date(\`\${completed[completed.length - 1]}T00:00:00\`);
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
