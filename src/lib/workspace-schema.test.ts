import { describe, expect, test } from "bun:test";
import {
  buildWorkspaceBackup,
  parseWorkspaceBackup,
  recoverWorkspace,
} from "./workspace-schema";
import { createEmptyWorkspace, type Goal, type Habit, type JournalEntry, type Review } from "./workspace-types";

const sampleGoal: Goal = {
  id: "g1",
  title: "Read 12 books",
  description: "One per month",
  category: "Academic",
  due: "2027-12-31",
  priority: "High",
  done: false,
  createdAt: "2027-01-01T09:00:00.000Z",
  milestones: [{ id: "m1", title: "Pick first book", done: true }],
};

const sampleHabit: Habit = {
  id: "h1",
  name: "Morning walk",
  frequency: "Weekly",
  days: [1, 3, 5],
  logs: ["2027-01-04"],
  createdAt: "2027-01-01T09:00:00.000Z",
};

const sampleJournal: JournalEntry = {
  id: "j1",
  title: "Good start",
  content: "Feeling focused today.",
  mood: "Good",
  date: "2027-01-04T18:00:00.000Z",
};

const sampleReview: Review = {
  id: "r1",
  period: "Weekly",
  wins: "Stayed consistent",
  lessons: "Start earlier",
  nextSteps: "Plan week on Sunday",
  rating: 4,
  date: "2027-01-05T20:00:00.000Z",
};

describe("recoverWorkspace", () => {
  test("recovers valid items and drops only malformed records", () => {
    const result = recoverWorkspace({
      resolutions: [sampleGoal, { id: "bad", title: "Missing fields" }],
      habits: [
        { ...sampleHabit, days: [5, 1, 3, 1], logs: ["2027-01-04", "2027-01-04"] },
        { id: "h-bad", name: "Empty weekly", frequency: "Weekly", days: [], logs: [], createdAt: "2027-01-01" },
      ],
      journal: [sampleJournal, { id: "j-bad", title: "Bad date", content: "x", mood: "Good", date: "not-a-date" }],
      reviews: [sampleReview, { id: "r-bad", period: "Weekly", wins: "", lessons: "", nextSteps: "", rating: 9, date: "2027-01-05T00:00:00Z" }],
    });

    expect(result.data.resolutions).toHaveLength(1);
    expect(result.data.habits).toHaveLength(1);
    expect(result.data.habits[0].days).toEqual([1, 3, 5]);
    expect(result.data.habits[0].logs).toEqual(["2027-01-04"]);
    expect(result.data.journal).toHaveLength(1);
    expect(result.data.reviews).toHaveLength(1);
    expect(result.droppedCount).toBe(4);
    expect(result.droppedSections).toEqual(["resolutions", "habits", "journal", "reviews"]);
  });

  test("handles null or undefined workspace safely with zero drops", () => {
    expect(recoverWorkspace(null)).toEqual({
      data: createEmptyWorkspace(),
      droppedCount: 0,
      droppedSections: [],
    });
  });

  test("normalizes daily habit days and missing milestones array", () => {
    const { milestones: _omit, ...goalWithoutMilestones } = sampleGoal;
    void _omit;
    const result = recoverWorkspace({
      resolutions: [goalWithoutMilestones],
      habits: [{ id: "h2", name: "Read", frequency: "Daily", days: [], logs: [], createdAt: "2027-01-01" }],
      journal: [],
      reviews: [],
    });

    expect(result.droppedCount).toBe(0);
    expect(result.data.resolutions[0].milestones).toEqual([]);
    expect(result.data.habits[0].days).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  test("accepts flexible weekly habits and linked resolution IDs", () => {
    const result = recoverWorkspace({
      resolutions: [sampleGoal],
      habits: [
        {
          id: "h-flex",
          name: "Walk outdoors",
          frequency: "Weekly",
          days: [],
          weeklyTarget: 3,
          goalId: sampleGoal.id,
          logs: ["2027-01-04"],
          createdAt: "2027-01-01T00:00:00.000Z",
        },
      ],
      journal: [],
      reviews: [],
    });

    expect(result.droppedCount).toBe(0);
    expect(result.data.habits[0].weeklyTarget).toBe(3);
    expect(result.data.habits[0].goalId).toBe(sampleGoal.id);
  });
});

describe("parseWorkspaceBackup", () => {
  test("round-trips a valid v1 backup envelope", () => {
    const backup = buildWorkspaceBackup({
      resolutions: [sampleGoal],
      habits: [sampleHabit],
      journal: [sampleJournal],
      reviews: [sampleReview],
    });
    const parsed = parseWorkspaceBackup(JSON.stringify(backup));
    expect(parsed.ok).toBe(true);
    if (parsed.ok && parsed.kind === "full") {
      expect(parsed.data.resolutions).toHaveLength(1);
      expect(parsed.data.habits).toHaveLength(1);
      expect(parsed.data.journal).toHaveLength(1);
      expect(parsed.data.reviews).toHaveLength(1);
    }
  });

  test("accepts legacy resolutions-only array backups", () => {
    const parsed = parseWorkspaceBackup(JSON.stringify([sampleGoal]));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.kind).toBe("legacy-goals");
    }
  });

  test("rejects malformed JSON and wrong app metadata", () => {
    expect(parseWorkspaceBackup("{bad").ok).toBe(false);
    expect(parseWorkspaceBackup(JSON.stringify({ app: "Other App", version: 1 })).ok).toBe(false);
    expect(parseWorkspaceBackup(JSON.stringify({ app: "Project 365", version: 99 })).ok).toBe(false);
  });
});
