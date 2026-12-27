export type HabitSchedule = {
  frequency: "Daily" | "Weekly";
  days: number[];
  logs: string[];
};

export function localDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isHabitScheduledOn(habit: Pick<HabitSchedule, "frequency" | "days">, date: Date = new Date()): boolean {
  return habit.frequency === "Daily" || habit.days.includes(date.getDay());
}

/**
 * Counts consecutive scheduled check-ins. An unchecked scheduled day today
 * does not erase yesterday's streak; non-scheduled days are skipped.
 */
export function calculateHabitStreak(habit: HabitSchedule, today: Date = new Date()): number {
  const completed = new Set(habit.logs);
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  if (isHabitScheduledOn(habit, cursor) && !completed.has(localDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streak = 0;
  // A streak cannot contain more completed dates than the log contains.
  while (streak < completed.size) {
    if (isHabitScheduledOn(habit, cursor)) {
      if (!completed.has(localDateKey(cursor))) break;
      streak += 1;
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
