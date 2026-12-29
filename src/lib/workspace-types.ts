export type Category =
  | "Financial"
  | "Academic"
  | "Career"
  | "Personal"
  | "Health"
  | "Relationships"
  | "Creative"
  | "Spiritual";

export type Priority = "High" | "Medium" | "Low";

export type Milestone = {
  id: string;
  title: string;
  done: boolean;
  deadline?: string;
};

export type Habit = {
  id: string;
  name: string;
  frequency: "Daily" | "Weekly";
  days: number[];
  /** Optional flexible weekly target (1–7 times per week on any days). */
  weeklyTarget?: number;
  /** Optional linked resolution ID so daily habits connect to annual intentions. */
  goalId?: string;
  logs: string[];
  createdAt: string;
};

export type JournalEntry = {
  id: string;
  title: string;
  content: string;
  mood: string;
  date: string;
};

export type Review = {
  id: string;
  period: string;
  wins: string;
  lessons: string;
  nextSteps: string;
  rating: number;
  date: string;
};

export type Goal = {
  id: string;
  title: string;
  description: string;
  category: Category;
  due: string;
  priority: Priority;
  done: boolean;
  createdAt: string;
  completedAt?: string;
  archived?: boolean;
  milestones: Milestone[];
};

export type WorkspaceData = {
  resolutions: Goal[];
  habits: Habit[];
  journal: JournalEntry[];
  reviews: Review[];
};

export type WorkspaceBackup = WorkspaceData & {
  app: "Project 365";
  version: 1;
  exportedAt: string;
};

export const CATEGORIES: readonly Category[] = [
  "Financial",
  "Academic",
  "Career",
  "Personal",
  "Health",
  "Relationships",
  "Creative",
  "Spiritual",
] as const;

export const PRIORITIES: readonly Priority[] = ["High", "Medium", "Low"] as const;

export const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export const JOURNAL_MOODS = ["Great", "Good", "Okay", "Low", "Stressed"] as const;

export const REVIEW_PERIODS = ["Weekly", "Monthly", "Quarterly", "Yearly"] as const;

export function createEmptyWorkspace(): WorkspaceData {
  return {
    resolutions: [],
    habits: [],
    journal: [],
    reviews: [],
  };
}
