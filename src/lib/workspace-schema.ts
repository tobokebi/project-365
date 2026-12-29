import { z } from "zod";
import { isValidDateKey } from "@/lib/habits";
import {
  CATEGORIES,
  PRIORITIES,
  createEmptyWorkspace,
  type Goal,
  type Habit,
  type JournalEntry,
  type Review,
  type WorkspaceBackup,
  type WorkspaceData,
} from "@/lib/workspace-types";

const dateKeySchema = z.string().refine(isValidDateKey, "Invalid date key");
const isoDateSchema = z.string().refine((value) => !Number.isNaN(Date.parse(value)), "Invalid date");

export const milestoneSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  done: z.boolean(),
  deadline: z.string().optional(),
});

export const goalSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  description: z.string(),
  category: z.enum(CATEGORIES as unknown as [typeof CATEGORIES[number], ...typeof CATEGORIES[number][]]),
  due: z.string(),
  priority: z.enum(PRIORITIES as unknown as [typeof PRIORITIES[number], ...typeof PRIORITIES[number][]]),
  done: z.boolean(),
  createdAt: z.string(),
  completedAt: z.string().optional(),
  archived: z.boolean().optional(),
  milestones: z.array(milestoneSchema).optional().default([]),
});

export const habitSchema = z
  .object({
    id: z.string().min(1),
    name: z.string(),
    frequency: z.enum(["Daily", "Weekly"]),
    days: z.array(z.number().int().min(0).max(6)),
    weeklyTarget: z.number().int().min(1).max(7).optional(),
    goalId: z.string().min(1).optional(),
    logs: z.array(dateKeySchema),
    createdAt: z.string(),
  })
  .transform((habit) => {
    const uniqueDays = [...new Set(habit.days)].sort((a, b) => a - b);
    const uniqueLogs = [...new Set(habit.logs)];
    return {
      ...habit,
      days:
        habit.frequency === "Daily"
          ? [0, 1, 2, 3, 4, 5, 6]
          : habit.weeklyTarget
            ? [0, 1, 2, 3, 4, 5, 6]
            : uniqueDays,
      logs: uniqueLogs,
    };
  })
  .refine(
    (habit) => habit.frequency !== "Weekly" || Boolean(habit.weeklyTarget) || habit.days.length > 0,
    {
      message: "Weekly habit must have at least one scheduled day or a weekly target",
    },
  );

export const journalEntrySchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  content: z.string(),
  mood: z.string(),
  date: isoDateSchema,
});

export const reviewSchema = z.object({
  id: z.string().min(1),
  period: z.string(),
  wins: z.string(),
  lessons: z.string(),
  nextSteps: z.string(),
  rating: z.number().int().min(1).max(5),
  date: isoDateSchema,
});

export const workspaceBackupSchema = z.object({
  app: z.literal("Project 365"),
  version: z.literal(1),
  exportedAt: z.string(),
  resolutions: z.array(goalSchema),
  habits: z.array(habitSchema),
  journal: z.array(journalEntrySchema),
  reviews: z.array(reviewSchema),
});

export type WorkspaceRecoveryResult = {
  data: WorkspaceData;
  droppedCount: number;
  droppedSections: string[];
};

function recoverArray<T>(
  raw: unknown,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
): { items: T[]; dropped: number } {
  if (!Array.isArray(raw)) {
    return { items: [], dropped: raw === undefined || raw === null ? 0 : 1 };
  }
  const items: T[] = [];
  let dropped = 0;
  for (const entry of raw) {
    const parsed = schema.safeParse(entry);
    if (parsed.success) items.push(parsed.data);
    else dropped += 1;
  }
  return { items, dropped };
}

/**
 * Validates workspace data per item so a single malformed record never wipes
 * out the rest of a user's resolutions, habits, journal entries, or reviews.
 */
export function recoverWorkspace(raw: unknown): WorkspaceRecoveryResult {
  if (!raw || typeof raw !== "object") {
    return {
      data: createEmptyWorkspace(),
      droppedCount: raw === undefined || raw === null ? 0 : 1,
      droppedSections: raw === undefined || raw === null ? [] : ["workspace"],
    };
  }

  const record = raw as Record<string, unknown>;
  const goals = recoverArray<Goal>(record.resolutions, goalSchema);
  const habits = recoverArray<Habit>(record.habits, habitSchema);
  const journal = recoverArray<JournalEntry>(record.journal, journalEntrySchema);
  const reviews = recoverArray<Review>(record.reviews, reviewSchema);

  const droppedSections: string[] = [];
  if (goals.dropped) droppedSections.push("resolutions");
  if (habits.dropped) droppedSections.push("habits");
  if (journal.dropped) droppedSections.push("journal");
  if (reviews.dropped) droppedSections.push("reviews");

  return {
    data: {
      resolutions: goals.items,
      habits: habits.items,
      journal: journal.items,
      reviews: reviews.items,
    },
    droppedCount: goals.dropped + habits.dropped + journal.dropped + reviews.dropped,
    droppedSections,
  };
}

export function buildWorkspaceBackup(data: WorkspaceData): WorkspaceBackup {
  return {
    app: "Project 365",
    version: 1,
    exportedAt: new Date().toISOString(),
    resolutions: data.resolutions,
    habits: data.habits,
    journal: data.journal,
    reviews: data.reviews,
  };
}

export type BackupParseResult =
  | { ok: true; kind: "legacy-goals"; resolutions: Goal[] }
  | { ok: true; kind: "full"; data: WorkspaceData }
  | { ok: false; error: string };

export function parseWorkspaceBackup(rawJson: string): BackupParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: "The selected file is not valid JSON." };
  }

  // Legacy exports were plain arrays containing resolutions only.
  if (Array.isArray(parsed)) {
    const result = z.array(goalSchema).safeParse(parsed);
    if (!result.success) {
      return { ok: false, error: "Invalid legacy resolution backup." };
    }
    return { ok: true, kind: "legacy-goals", resolutions: result.data };
  }

  const backup = workspaceBackupSchema.safeParse(parsed);
  if (!backup.success) {
    return { ok: false, error: "Choose a valid Project 365 workspace backup." };
  }

  return {
    ok: true,
    kind: "full",
    data: {
      resolutions: backup.data.resolutions,
      habits: backup.data.habits,
      journal: backup.data.journal,
      reviews: backup.data.reviews,
    },
  };
}
