import { describe, expect, test } from "bun:test";
import {
  calculateHabitStreak,
  calculateLongestHabitStreak,
  countHabitCheckInsThisWeek,
  isFlexibleWeeklyHabit,
  isHabitScheduledOn,
  isValidDateKey,
  localDateKey,
  parseLocalDay,
  toLocalDateKey,
} from "./habits";

const date = (day: number) => new Date(2027, 0, day);

describe("localDateKey", () => {
  test("formats a local calendar date without UTC conversion", () => {
    expect(localDateKey(date(4))).toBe("2027-01-04");
  });

  test("validates real calendar dates and rejects impossible ones", () => {
    expect(isValidDateKey("2027-02-28")).toBe(true);
    expect(isValidDateKey("2027-02-29")).toBe(false);
    expect(isValidDateKey("2028-02-29")).toBe(true);
    expect(isValidDateKey("not-a-date")).toBe(false);
  });

  test("parses YYYY-MM-DD keys at local start of day", () => {
    const parsed = parseLocalDay("2027-06-15");
    expect(parsed?.getFullYear()).toBe(2027);
    expect(parsed?.getMonth()).toBe(5);
    expect(parsed?.getDate()).toBe(15);
    expect(parsed?.getHours()).toBe(0);
    expect(toLocalDateKey("2027-06-15")).toBe("2027-06-15");
    expect(parseLocalDay("invalid")).toBeNull();
  });
});

describe("habit scheduling", () => {
  test("daily habits are scheduled every day", () => {
    expect(isHabitScheduledOn({ frequency: "Daily", days: [] }, date(3))).toBe(true);
  });

  test("weekly habits only run on selected weekdays", () => {
    // 4 January 2027 is Monday (1); 5 January is Tuesday (2).
    const habit = { frequency: "Weekly" as const, days: [1, 3, 5] };
    expect(isHabitScheduledOn(habit, date(4))).toBe(true);
    expect(isHabitScheduledOn(habit, date(5))).toBe(false);
  });
});

describe("calculateHabitStreak", () => {
  test("counts a daily streak including today", () => {
    const habit = { frequency: "Daily" as const, days: [], logs: ["2027-01-02", "2027-01-03", "2027-01-04"] };
    expect(calculateHabitStreak(habit, date(4))).toBe(3);
  });

  test("preserves the previous streak while today's check-in is pending", () => {
    const habit = { frequency: "Daily" as const, days: [], logs: ["2027-01-02", "2027-01-03"] };
    expect(calculateHabitStreak(habit, date(4))).toBe(2);
  });

  test("breaks a streak at a missed scheduled day", () => {
    const habit = { frequency: "Daily" as const, days: [], logs: ["2027-01-01", "2027-01-03", "2027-01-04"] };
    expect(calculateHabitStreak(habit, date(4))).toBe(2);
  });

  test("skips days that are not scheduled for weekly habits", () => {
    const habit = { frequency: "Weekly" as const, days: [1, 3, 5], logs: ["2027-01-01", "2027-01-04"] };
    expect(calculateHabitStreak(habit, date(5))).toBe(2);
  });

  test("returns zero when the most recent scheduled check-in was missed", () => {
    const habit = { frequency: "Weekly" as const, days: [1, 3, 5], logs: ["2027-01-01"] };
    expect(calculateHabitStreak(habit, date(5))).toBe(0);
  });
});

describe("calculateLongestHabitStreak", () => {
  test("records the longest completed daily run, not just the current run", () => {
    const habit = { frequency: "Daily" as const, days: [], logs: ["2027-01-01", "2027-01-02", "2027-01-04", "2027-01-05", "2027-01-06"] };
    expect(calculateLongestHabitStreak(habit)).toBe(3);
  });

  test("skips unscheduled days when recording weekly streaks", () => {
    const habit = { frequency: "Weekly" as const, days: [1, 3, 5], logs: ["2027-01-01", "2027-01-04", "2027-01-06"] };
    expect(calculateLongestHabitStreak(habit)).toBe(3);
  });

  test("returns zero when there are no valid check-in dates", () => {
    const habit = { frequency: "Daily" as const, days: [], logs: ["not-a-date"] };
    expect(calculateLongestHabitStreak(habit)).toBe(0);
  });
});

describe("flexible weekly habits", () => {
  test("are scheduled on any day of the week", () => {
    const habit = { frequency: "Weekly" as const, days: [], weeklyTarget: 3 };
    expect(isFlexibleWeeklyHabit(habit)).toBe(true);
    expect(isHabitScheduledOn(habit, date(5))).toBe(true);
  });

  test("counts check-ins within the current Monday–Sunday week", () => {
    // 2027-01-04 is Monday, 2027-01-10 is Sunday; 2027-01-03 is previous Sunday.
    const habit = { logs: ["2027-01-03", "2027-01-04", "2027-01-06", "2027-01-09"] };
    expect(countHabitCheckInsThisWeek(habit, date(6))).toBe(3);
  });

  test("calculates current and longest week streaks", () => {
    const habit = {
      frequency: "Weekly" as const,
      days: [],
      weeklyTarget: 2,
      logs: [
        // Week of Dec 21, 2026 (2 logs - met)
        "2026-12-22",
        "2026-12-25",
        // Week of Dec 28, 2026 (2 logs - met)
        "2026-12-29",
        "2027-01-02",
        // Week of Jan 4, 2027 (1 log - pending)
        "2027-01-05",
      ],
    };
    expect(calculateHabitStreak(habit, date(6))).toBe(2);
    expect(calculateLongestHabitStreak(habit)).toBe(2);
  });
});
