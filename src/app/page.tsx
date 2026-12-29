"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { usePathname } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { OfflineWorkspaceConflictError, readOfflineWorkspace, replaceOfflineWorkspaceFromCloud, syncOfflineWorkspace, writeOfflineWorkspace } from "@/lib/offline-workspace";
import AuthScreen from "@/components/auth-screen";
import ActivityHeatmap from "@/components/activity-heatmap";
import DeeperAnalytics from "@/components/deeper-analytics";
import CalendarTimeline, { type CalendarEvent } from "@/components/calendar-timeline";
import { calculateHabitStreak, isHabitScheduledOn, localDateKey } from "@/lib/habits";
import {
  Activity, BookOpen, CalendarDays, Check, CircleDollarSign, Compass,
  Download, Flame, GraduationCap, Heart, LayoutDashboard, Menu, Plus,
  Search, Sparkles, Target, TrendingUp, Users, X, BriefcaseBusiness,
  Palette, Dumbbell, Pencil, Trash2, Upload, Filter, Archive, ChevronDown, ChevronRight, ListChecks
} from "lucide-react";

type Category = "Financial" | "Academic" | "Career" | "Personal" | "Health" | "Relationships" | "Creative" | "Spiritual";
type Priority = "High" | "Medium" | "Low";
type Milestone = { id: string; title: string; done: boolean; deadline?: string };
type Habit = { id: string; name: string; frequency: "Daily" | "Weekly"; days: number[]; logs: string[]; createdAt: string };
type JournalEntry = { id: string; title: string; content: string; mood: string; date: string };
type Review = { id: string; period: string; wins: string; lessons: string; nextSteps: string; rating: number; date: string };
type Goal = {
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

const weekdayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const categories: { name: Category; icon: typeof Target; tint: string }[] = [
  { name: "Financial", icon: CircleDollarSign, tint: "text-emerald-300" },
  { name: "Academic", icon: GraduationCap, tint: "text-sky-300" },
  { name: "Career", icon: BriefcaseBusiness, tint: "text-violet-300" },
  { name: "Personal", icon: Compass, tint: "text-amber-200" },
  { name: "Health", icon: Dumbbell, tint: "text-rose-300" },
  { name: "Relationships", icon: Users, tint: "text-pink-300" },
  { name: "Creative", icon: Palette, tint: "text-orange-300" },
  { name: "Spiritual", icon: Heart, tint: "text-indigo-300" },
];

function isGoal(value: unknown): value is Goal {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return typeof item.id === "string" &&
    typeof item.title === "string" &&
    typeof item.description === "string" &&
    categories.some((category) => category.name === item.category) &&
    typeof item.due === "string" &&
    ["High", "Medium", "Low"].includes(String(item.priority)) &&
    typeof item.done === "boolean" &&
    typeof item.createdAt === "string" &&
    (item.completedAt === undefined || typeof item.completedAt === "string") &&
    (item.archived === undefined || typeof item.archived === "boolean") &&
    (item.milestones === undefined || (Array.isArray(item.milestones) && item.milestones.every((step) => !!step && typeof step === "object" && typeof (step as Record<string, unknown>).id === "string" && typeof (step as Record<string, unknown>).title === "string" && typeof (step as Record<string, unknown>).done === "boolean" && ((step as Record<string, unknown>).deadline === undefined || typeof (step as Record<string, unknown>).deadline === "string"))));
}

function isHabit(value: unknown): value is Habit {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return typeof item.id === "string" &&
    typeof item.name === "string" &&
    (item.frequency === "Daily" || item.frequency === "Weekly") &&
    Array.isArray(item.days) &&
    item.days.every((day) => Number.isInteger(day) && day >= 0 && day <= 6) &&
    (item.frequency !== "Weekly" || (item.days.length > 0 && new Set(item.days).size === item.days.length)) &&
    Array.isArray(item.logs) &&
    item.logs.every((date) => typeof date === "string" && isValidDateKey(date)) &&
    typeof item.createdAt === "string";
}

function isJournalEntry(value: unknown): value is JournalEntry {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return typeof item.id === "string" &&
    typeof item.title === "string" &&
    typeof item.content === "string" &&
    typeof item.mood === "string" &&
    typeof item.date === "string" &&
    !Number.isNaN(Date.parse(item.date));
}

function isReview(value: unknown): value is Review {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return typeof item.id === "string" &&
    typeof item.period === "string" &&
    typeof item.wins === "string" &&
    typeof item.lessons === "string" &&
    typeof item.nextSteps === "string" &&
    typeof item.rating === "number" &&
    Number.isInteger(item.rating) && item.rating >= 1 && item.rating <= 5 &&
    typeof item.date === "string" &&
    !Number.isNaN(Date.parse(item.date));
}

function isValidDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function formatDate(value: string) {
  if (!value) return "No deadline";
  const date = new Date(value + "T00:00:00");
  return Number.isNaN(date.getTime())
    ? "No deadline"
    : date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export default function Home() {
  const pathname = usePathname();
  const page = pathname === "/" ? "/dashboard" : pathname;
  const [goals, setGoals] = useState<Goal[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [journal, setJournal] = useState<JournalEntry[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [habitName, setHabitName] = useState("");
  const [habitFrequency, setHabitFrequency] = useState<"Daily" | "Weekly">("Daily");
  const [habitDays, setHabitDays] = useState<number[]>([1,2,3,4,5,6,0]);
  const [journalTitle, setJournalTitle] = useState("");
  const [journalContent, setJournalContent] = useState("");
  const [journalMood, setJournalMood] = useState("Good");
  const [journalQuery, setJournalQuery] = useState("");
  const [journalDate, setJournalDate] = useState("");
  const [reviewPeriod, setReviewPeriod] = useState("Weekly");
  const [reviewWins, setReviewWins] = useState("");
  const [reviewLessons, setReviewLessons] = useState("");
  const [reviewNext, setReviewNext] = useState("");
  const [reviewRating, setReviewRating] = useState(3);
  const [loaded, setLoaded] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saveState, setSaveState] = useState<"saved" | "saving" | "offline" | "error">("saved");
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<Category | "All">("All");
  const [statusFilter, setStatusFilter] = useState<"All" | "Active" | "Completed">("All");
  const [showArchived, setShowArchived] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<Category>("Personal");
  const [due, setDue] = useState("2027-12-31");
  const [priority, setPriority] = useState<Priority>("Medium");
  const [notice, setNotice] = useState("");
  const [milestoneDraft, setMilestoneDraft] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [milestoneDueDraft, setMilestoneDueDraft] = useState("");
  const [sortOrder, setSortOrder] = useState<"due" | "priority" | "created">("due");
  const importRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) setNotice(error.message);
      setUser(data.session?.user ?? null);
      setAuthLoading(false);
    });
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
      if (!session) {
        setGoals([]);
        setHabits([]);
        setJournal([]);
        setReviews([]);
        setLoaded(false);
        setLoadError("");
      }
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, [supabase]);

  useEffect(() => {
    if (!supabase || !user) return;
    let active = true;
    setLoaded(false);
    setLoadError("");

    const applyWorkspace = (value: unknown) => {
      const workspace = value && typeof value === "object" ? value as Record<string, unknown> : {};
      const nextGoals = Array.isArray(workspace.resolutions) && workspace.resolutions.every(isGoal)
        ? (workspace.resolutions as Goal[]).map((goal) => ({ ...goal, milestones: goal.milestones ?? [] }))
        : [];
      const nextHabits = Array.isArray(workspace.habits) && workspace.habits.every(isHabit) ? workspace.habits as Habit[] : [];
      const nextJournal = Array.isArray(workspace.journal) && workspace.journal.every(isJournalEntry) ? workspace.journal as JournalEntry[] : [];
      const nextReviews = Array.isArray(workspace.reviews) && workspace.reviews.every(isReview) ? workspace.reviews as Review[] : [];
      setGoals(nextGoals);
      setHabits(nextHabits);
      setJournal(nextJournal);
      setReviews(nextReviews);
    };

    const loadWorkspace = async () => {
      let local = null;
      try {
        local = await readOfflineWorkspace<{ resolutions: Goal[]; habits: Habit[]; journal: JournalEntry[]; reviews: Review[] }>(user.id);
      } catch {
        // Cloud access can still work when browser storage is unavailable.
      }
      if (!active) return;

      if (local && local.revision > local.syncedRevision) {
        applyWorkspace(local.data);
        setLoaded(true);
        setSaveState(navigator.onLine ? "saving" : "offline");
        if (navigator.onLine) {
          try {
            await syncOfflineWorkspace(user.id, supabase);
            if (active) setSaveState("saved");
          } catch (error) {
            if (active) {
              setSaveState(navigator.onLine ? "error" : "offline");
              if (error instanceof OfflineWorkspaceConflictError) setNotice("Another device has newer workspace changes. Your offline copy is safe; export a backup before resolving the conflict.");
            }
          }
        }
        return;
      }

      if (!navigator.onLine) {
        if (local) {
          applyWorkspace(local.data);
          setLoaded(true);
          setSaveState("offline");
        } else {
          setLoadError("Connect to the internet once to download your private workspace for offline use.");
        }
        return;
      }

      const { data, error } = await supabase
        .from("workspaces")
        .select("data, updated_at")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!active) return;
      if (error) {
        if (local) {
          applyWorkspace(local.data);
          setLoaded(true);
          setSaveState("error");
          setNotice("Couldn't refresh from the cloud. Showing your saved copy on this device.");
        } else {
          setLoadError(error.message);
        }
        return;
      }

      const workspace = data?.data ?? { resolutions: [], habits: [], journal: [], reviews: [] };
      applyWorkspace(workspace);
      try {
        await replaceOfflineWorkspaceFromCloud(user.id, workspace, data?.updated_at ?? null);
      } catch {
        setNotice("Workspace loaded, but this browser couldn't save an offline copy.");
      }
      if (active) {
        setLoaded(true);
        setSaveState("saved");
      }
    };

    void loadWorkspace();
    return () => { active = false; };
  }, [supabase, user]);

  useEffect(() => {
    if (!loaded || !user || !supabase) return;
    setSaveState(navigator.onLine ? "saving" : "offline");
    const timeout = window.setTimeout(async () => {
      const snapshot = { resolutions: goals, habits, journal, reviews };
      try {
        await writeOfflineWorkspace(user.id, snapshot);
        if (!navigator.onLine) {
          setSaveState("offline");
          return;
        }
        await syncOfflineWorkspace(user.id, supabase);
        setSaveState("saved");
      } catch (error) {
        setSaveState(navigator.onLine ? "error" : "offline");
        setNotice(error instanceof OfflineWorkspaceConflictError
          ? "Another device changed this workspace while you were offline. Your local copy is preserved; export a backup before resolving the conflict."
          : "Your changes are kept locally when browser storage is available. Cloud sync will retry when the connection is available.");
      }
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [goals, habits, journal, reviews, loaded, user, supabase]);

  useEffect(() => {
    if (!user || !supabase) return;
    const handleOffline = () => setSaveState("offline");
    const handleOnline = async () => {
      if (!loaded) return;
      setSaveState("saving");
      try {
        await syncOfflineWorkspace(user.id, supabase);
        setSaveState("saved");
      } catch (error) {
        setSaveState("error");
        setNotice(error instanceof OfflineWorkspaceConflictError
          ? "Another device has newer workspace changes. Your offline copy is preserved; export a backup before resolving the conflict."
          : "Still waiting to sync your changes. Project 365 will retry.");
      }
    };
    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, [loaded, user, supabase]);

  const completed = goals.filter((goal) => goal.done).length;
  const active = goals.length - completed;
  const progress = goals.length ? Math.round((completed / goals.length) * 100) : 0;
  const filtered = useMemo(() => goals
    .filter((goal) => goal.title.toLowerCase().includes(query.toLowerCase()) ||
      goal.description.toLowerCase().includes(query.toLowerCase()))
    .filter((goal) => categoryFilter === "All" || goal.category === categoryFilter)
    .filter((goal) => Boolean(goal.archived) === showArchived)
    .filter((goal) => statusFilter === "All" || (statusFilter === "Completed" ? goal.done : !goal.done))
    .sort((a, b) => sortOrder === "priority" ? ["High","Medium","Low"].indexOf(a.priority)-["High","Medium","Low"].indexOf(b.priority) : sortOrder === "created" ? b.createdAt.localeCompare(a.createdAt) : Number(a.done)-Number(b.done) || a.due.localeCompare(b.due)), [goals, query, categoryFilter, statusFilter, showArchived, sortOrder]);
  const activityDays = useMemo(() => {
    const counts = new Map<string, number>();
    const add = (date: string) => { const key = date.slice(0, 10); counts.set(key, (counts.get(key) ?? 0) + 1); };
    goals.forEach((goal) => { if (goal.done && goal.completedAt) add(goal.completedAt); });
    habits.forEach((habit) => habit.logs.forEach(add));
    journal.forEach((entry) => add(entry.date));
    reviews.forEach((review) => add(review.date));
    return Array.from(counts, ([date, count]) => ({ date, count }));
  }, [goals, habits, journal, reviews]);
  const calendarEvents = useMemo<CalendarEvent[]>(() => {
    const events: CalendarEvent[] = [];
    goals.forEach((goal) => {
      if (isValidDateKey(goal.due)) events.push({ id: `goal-due-${goal.id}`, date: goal.due, title: goal.title, kind: "Resolution", detail: `${goal.done ? "Completed resolution" : "Resolution deadline"} · ${goal.category}` });
      if (goal.done && goal.completedAt) events.push({ id: `goal-done-${goal.id}`, date: goal.completedAt.slice(0, 10), title: goal.title, kind: "Resolution", detail: "Resolution completed" });
    });
    habits.forEach((habit) => habit.logs.forEach((date) => events.push({ id: `habit-${habit.id}-${date}`, date, title: habit.name, kind: "Habit", detail: "Habit check-in" })));
    journal.forEach((entry) => events.push({ id: `journal-${entry.id}`, date: entry.date.slice(0, 10), title: entry.title, kind: "Journal", detail: entry.mood ? `Mood: ${entry.mood}` : undefined }));
    reviews.forEach((review) => events.push({ id: `review-${review.id}`, date: review.date.slice(0, 10), title: `${review.period} reflection`, kind: "Review", detail: `Rating: ${review.rating}/5` }));
    return events.filter((event) => isValidDateKey(event.date));
  }, [goals, habits, journal, reviews]);
  const visibleJournal = journal.filter((entry) => (entry.title + " " + entry.content).toLowerCase().includes(journalQuery.toLowerCase()) && (!journalDate || entry.date.slice(0, 10) === journalDate));

  function openCreate() {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setCategory("Personal");
    setDue("2027-12-31");
    setPriority("Medium");
    setModalOpen(true);
  }

  function openEdit(goal: Goal) {
    setEditingId(goal.id);
    setTitle(goal.title);
    setDescription(goal.description);
    setCategory(goal.category);
    setDue(goal.due);
    setPriority(goal.priority);
    setModalOpen(true);
  }

  function saveGoal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    if (editingId) {
      setGoals((items) => items.map((item) => item.id === editingId
        ? { ...item, title: cleanTitle, description: description.trim(), category, due, priority }
        : item));
      setNotice("Resolution updated.");
    } else {
      const next: Goal = {
        id: crypto.randomUUID(),
        title: cleanTitle,
        description: description.trim(),
        category,
        due,
        priority,
        done: false,
        createdAt: new Date().toISOString(),
        milestones: [],
      };
      setGoals((items) => [next, ...items]);
      setNotice("Resolution added.");
    }
    setModalOpen(false);
    setEditingId(null);
  }

  function toggleGoal(id: string) {
    setGoals((items) => items.map((item) => item.id === id
      ? { ...item, done: !item.done, completedAt: item.done ? undefined : new Date().toISOString() }
      : item));
  }

  function addMilestone(goalId: string) {
    const cleanTitle = milestoneDraft.trim();
    if (!cleanTitle) return;
    setGoals((items) => items.map((goal) => goal.id === goalId
      ? { ...goal, milestones: [...(goal.milestones ?? []), { id: crypto.randomUUID(), title: cleanTitle, done: false, ...(milestoneDueDraft ? { deadline: milestoneDueDraft } : {}) }] }
      : goal));
    setMilestoneDraft("");
    setMilestoneDueDraft("");
    setNotice("Milestone added.");
  }

  function toggleMilestone(goalId: string, milestoneId: string) {
    setGoals((items) => items.map((goal) => goal.id === goalId
      ? { ...goal, milestones: (goal.milestones ?? []).map((step) => step.id === milestoneId ? { ...step, done: !step.done } : step) }
      : goal));
  }

  function removeMilestone(goalId: string, milestoneId: string) {
    setGoals((items) => items.map((goal) => goal.id === goalId
      ? { ...goal, milestones: (goal.milestones ?? []).filter((step) => step.id !== milestoneId) }
      : goal));
  }

  function archiveGoal(id: string) {
    setGoals(items => items.map(goal => goal.id === id ? { ...goal, archived: !goal.archived } : goal));
    setNotice(goals.find(goal => goal.id === id)?.archived ? "Resolution restored." : "Resolution archived.");
  }

  function deleteGoal(id: string) {
    const target = goals.find((goal) => goal.id === id);
    if (!target || !window.confirm(`Delete “${target.title}”? This cannot be undone unless you have a backup.`)) return;
    setGoals((items) => items.filter((item) => item.id !== id));
    setNotice("Resolution deleted.");
  }


  function addHabit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = habitName.trim();
    if (!name) return;
    if (habitFrequency === "Weekly" && habitDays.length === 0) { setNotice("Choose at least one day for a weekly habit."); return; }
    setHabits(items => [{ id: crypto.randomUUID(), name, frequency: habitFrequency, days: habitFrequency === "Daily" ? [0,1,2,3,4,5,6] : [...habitDays], logs: [], createdAt: new Date().toISOString() }, ...items]);
    setHabitName(""); setNotice("Habit created.");
  }

  function toggleHabitDate(habitId: string, date: string) {
    const today = localDateKey();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today) {
      setNotice("Future dates cannot be checked in. You can record today or correct a previous scheduled day.");
      return;
    }
    const [year, month, day] = date.split("-").map(Number);
    const targetDate = new Date(year, month - 1, day);
    if (targetDate.getFullYear() !== year || targetDate.getMonth() !== month - 1 || targetDate.getDate() !== day) {
      setNotice("That date is not valid.");
      return;
    }
    const habit = habits.find(item => item.id === habitId);
    if (!habit || !isHabitScheduledOn(habit, targetDate)) {
      setNotice("This habit is not scheduled for that day.");
      return;
    }
    setHabits(items => items.map(item => item.id === habitId
      ? { ...item, logs: item.logs.includes(date) ? item.logs.filter(value => value !== date) : [...item.logs, date] }
      : item));
  }

  function toggleHabit(habit: Habit) {
    toggleHabitDate(habit.id, localDateKey());
  }

  function renameHabit(habit: Habit) {
    const next = window.prompt("Update habit name", habit.name)?.trim();
    if (next) setHabits(items => items.map(item => item.id === habit.id ? { ...item, name: next.slice(0, 80) } : item));
  }

  function editJournal(entry: JournalEntry) {
    const nextTitle = window.prompt("Edit entry title", entry.title);
    if (nextTitle === null) return;
    const nextContent = window.prompt("Edit journal entry", entry.content);
    if (nextContent === null || !nextContent.trim()) return;
    setJournal(items => items.map(item => item.id === entry.id
      ? { ...item, title: nextTitle.trim() || "Untitled entry", content: nextContent.trim() }
      : item));
    setNotice("Journal entry updated.");
  }

  function addJournal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const content = journalContent.trim(); if (!content) return;
    setJournal(items => [{ id: crypto.randomUUID(), title: journalTitle.trim() || "Untitled entry", content, mood: journalMood, date: new Date().toISOString() }, ...items]);
    setJournalTitle(""); setJournalContent(""); setNotice("Journal entry saved to your cloud workspace.");
  }

  function addReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setReviews(items => [{ id: crypto.randomUUID(), period: reviewPeriod, wins: reviewWins.trim(), lessons: reviewLessons.trim(), nextSteps: reviewNext.trim(), rating: reviewRating, date: new Date().toISOString() }, ...items]);
    setReviewWins(""); setReviewLessons(""); setReviewNext(""); setNotice("Review saved.");
  }

  function exportData() {
    const payload = {
      app: "Project 365",
      version: 1,
      exportedAt: new Date().toISOString(),
      resolutions: goals,
      habits,
      journal,
      reviews,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `project-365-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice("Backup exported.");
  }

  async function importData(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const parsed: unknown = JSON.parse(await file.text());

      // Legacy exports were plain arrays containing resolutions only.
      if (Array.isArray(parsed)) {
        if (!parsed.every(isGoal)) throw new Error("Invalid legacy backup");
        const importedGoals = parsed.map((goal) => ({ ...goal, milestones: goal.milestones ?? [] }));
        if (!window.confirm(`Import ${importedGoals.length} resolutions? Existing habits, journal entries and reviews will be kept.`)) return;
        setGoals(importedGoals);
        setNotice(`Imported ${importedGoals.length} resolutions. Other workspace data was left unchanged.`);
        return;
      }

      if (!parsed || typeof parsed !== "object") throw new Error("Invalid backup");
      const backup = parsed as Record<string, unknown>;
      if (backup.app !== "Project 365" || backup.version !== 1 ||
          !Array.isArray(backup.resolutions) || !backup.resolutions.every(isGoal) ||
          !Array.isArray(backup.habits) || !backup.habits.every(isHabit) ||
          !Array.isArray(backup.journal) || !backup.journal.every(isJournalEntry) ||
          !Array.isArray(backup.reviews) || !backup.reviews.every(isReview)) {
        throw new Error("Invalid full workspace backup");
      }

      const importedGoals = (backup.resolutions as Goal[]).map((goal) => ({ ...goal, milestones: goal.milestones ?? [] }));
      const importedHabits = backup.habits as Habit[];
      const importedJournal = backup.journal as JournalEntry[];
      const importedReviews = backup.reviews as Review[];
      const total = importedGoals.length + importedHabits.length + importedJournal.length + importedReviews.length;
      if (!window.confirm(`Restore the full workspace (${importedGoals.length} resolutions, ${importedHabits.length} habits, ${importedJournal.length} journal entries and ${importedReviews.length} reviews)? This replaces all current workspace data in your account.`)) return;

      setGoals(importedGoals);
      setHabits(importedHabits);
      setJournal(importedJournal);
      setReviews(importedReviews);
      setNotice(`Workspace restored successfully: ${total} items imported.`);
    } catch {
      setNotice("Import failed. Choose a valid Project 365 workspace backup.");
    } finally {
      event.target.value = "";
    }
  }

  if (authLoading) return <div className="grid min-h-screen place-items-center bg-[#090a0b] text-sm text-[#c9c5bc]">Checking your session…</div>;
  if (!user) return <AuthScreen />;
  if (!loaded) return <div className="grid min-h-screen place-items-center bg-[#090a0b] p-6 text-[#f4f1e9]"><div className="surface w-full max-w-md rounded-2xl p-6 text-center"><p className="text-sm font-semibold">{loadError ? "Could not load your workspace" : "Loading your workspace"}</p><p className="mt-2 text-xs text-[#969b9c]">{loadError || "Connecting to your private Project 365 data…"}</p>{loadError && <button onClick={() => setUser(current => current ? { ...current } : null)} className="mt-4 rounded-lg bg-[#d8b56b] px-4 py-2 text-xs font-semibold text-black">Retry</button>}</div></div>;

  return (
    <main id="main-content" tabIndex={-1} className="min-h-screen bg-[#10110f]">
      <a href="#main-content" className="skip-link">Skip to main content</a>
      <div className="mx-auto flex min-h-screen max-w-[1440px]">
        <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col overflow-y-auto border-r border-[#e9dfc5]/[.09] bg-[#141511] p-5 transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="flex items-center gap-3 px-2 py-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl border border-gold/30 bg-gold/10 text-gold"><Target size={20} /></div>
            <div><p className="text-sm font-semibold tracking-[.18em]">PROJECT 365</p><p className="mt-1 text-[10px] tracking-[.2em] text-muted">YOUR DIRECTION</p></div>
            <button onClick={() => setMobileOpen(false)} className="ml-auto text-muted lg:hidden" aria-label="Close menu"><X size={18} /></button>
          </div>
          <div className="mt-10"><p className="px-3 text-[10px] font-semibold uppercase tracking-[.16em] text-muted">Your space</p>
            <nav className="mt-3 space-y-1">
              {[{ label: "Dashboard", href: "/dashboard", icon: LayoutDashboard }, { label: "Resolutions", href: "/resolutions", icon: Target }, { label: "Habits", href: "/habits", icon: Activity }, { label: "Journal", href: "/journal", icon: BookOpen }, { label: "Calendar", href: "/calendar", icon: CalendarDays }, { label: "Analytics", href: "/analytics", icon: TrendingUp }, { label: "Reviews", href: "/reviews", icon: CalendarDays }].map(({ label, href, icon: Icon }) =>
                <a key={label} href={href} aria-current={page === href ? "page" : undefined} onClick={() => setMobileOpen(false)} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm ${page === href ? "border border-gold/15 bg-gold/[.08] text-[#e8cc91]" : "text-[#969b9c] hover:bg-white/[.04]"}`}>
                  <Icon size={17} />{label}
                </a>)}
            </nav>
          </div>
          <div className="mt-auto mb-5 shrink-0 rounded-xl border border-[#e9dfc5]/10 bg-[#1a1b16] p-4"><p className="text-[10px] font-semibold uppercase tracking-[.14em] text-gold">A note to self</p><p className="mt-3 font-serif text-lg leading-snug text-[#e8e1d2]">Progress has its own pace.</p><p className="mt-2 text-xs leading-5 text-muted">Make room for the small wins. They add up.</p></div>
          <div className="shrink-0 border-t border-white/[.07] pt-4"><p className="text-xs font-medium">Private workspace</p><p className="mt-1 text-[10px] leading-4 text-muted">Private cloud workspace · Synced to your account</p></div>
        </aside>
        {mobileOpen && <button onClick={() => setMobileOpen(false)} className="fixed inset-0 z-30 bg-black/60 lg:hidden" aria-label="Close navigation" />}

        <section id="overview" className="min-w-0 flex-1 px-4 py-5 sm:px-7 lg:h-screen lg:overflow-y-auto lg:px-10 lg:py-8">
          <header className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button onClick={() => setMobileOpen(true)} className="rounded-lg border border-white/10 p-2 text-muted lg:hidden" aria-label="Open menu"><Menu size={18} /></button>
              <div><p className="text-[11px] font-medium uppercase tracking-[.13em] text-gold">2027 / Personal workspace</p><p className="mt-1 text-sm text-[#d5d1c8]">{({"/dashboard":"Your year, intentionally designed.","/resolutions":"Your resolutions, milestones and priorities.","/habits":"Build consistency, one day at a time.","/journal":"A private space to reflect.","/calendar":"Your year at a glance.","/analytics":"Understand your progress.","/reviews":"Pause, reflect and adjust."} as Record<string,string>)[page] ?? "Your year, intentionally designed."}</p></div>
            </div>
            <div className="flex items-center gap-2"><a href="/profile" className="rounded-xl border border-white/10 px-3 py-2 text-xs text-[#c9c5bc] hover:border-gold/30 hover:text-[#e8cc91]">Profile & settings</a><span className="hidden rounded-full border border-emerald-400/20 bg-emerald-400/[.07] px-3 py-1.5 text-[10px] text-emerald-300 sm:inline">● PRIVATE WORKSPACE</span></div>
          </header>
          <div className="mt-3 flex justify-end">
            <div className="flex max-w-full flex-wrap items-center justify-end gap-x-3 gap-y-2 rounded-xl border border-white/10 bg-[#101213]/90 px-3 py-2 text-[10px] text-[#c9c5bc] shadow-lg backdrop-blur">
              <span className={saveState === "error" ? "text-rose-300" : saveState === "saving" ? "text-amber-200" : saveState === "offline" ? "text-amber-200" : "text-emerald-300"}>{saveState === "error" ? "Sync needs attention" : saveState === "saving" ? "Syncing…" : saveState === "offline" ? "Offline · saved on this device" : "All changes synced"}</span>
              <span className="hidden text-[#777d7d] sm:inline">{user.email}</span>
              <button onClick={async () => { await supabase?.auth.signOut(); }} className="border-l border-white/10 pl-3 text-[#e8cc91] hover:text-white">Sign out</button>
            </div>
          </div>
          {page !== "/dashboard" && <div className="mt-10 mb-7 border-b border-white/[.08] pb-6"><p className="text-[10px] font-semibold uppercase tracking-[.18em] text-gold">YOUR WORKSPACE</p><h1 className="mt-2 font-serif text-4xl font-medium tracking-tight text-[#f0eee7]">{({"/resolutions":"Resolutions","/habits":"Habits","/journal":"Journal","/calendar":"Calendar & timeline","/analytics":"Analytics","/reviews":"Reviews"} as Record<string,string>)[page] ?? "Workspace"}</h1></div>}

          <div className={`${page === "/dashboard" ? "" : "hidden"} mt-12 flex flex-col justify-between gap-6 border-b border-white/[.08] pb-8 md:flex-row md:items-end`}>
            <div><p className="text-[10px] font-semibold uppercase tracking-[.18em] text-gold">MONDAY NOTES · 2027</p><h1 className="mt-3 font-serif text-5xl font-medium tracking-[-.035em] text-[#f0eee7] sm:text-6xl">Make room<br className="hidden sm:block" /> for <span className="gold-text italic">what matters.</span></h1><p className="mt-4 max-w-lg text-sm leading-7 text-[#aaa99e]">A place to keep your intentions close, notice the progress you make, and begin again when you need to.</p></div>
            <button onClick={openCreate} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#d8b56b] px-5 py-3 text-sm font-semibold text-[#17130b] shadow-glow hover:bg-[#e7c985]"><Plus size={17} /> New resolution</button>
          </div>

          {notice && <div role="status" className="mt-5 flex items-center justify-between rounded-xl border border-gold/15 bg-gold/[.06] px-4 py-3 text-xs text-[#e8cc91]"><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss message"><X size={14} /></button></div>}

          <div className={`${page === "/dashboard" ? "" : "hidden"} mt-9 grid gap-3 sm:grid-cols-2 xl:grid-cols-4`}>
            <Stat label="Total resolutions" value={String(goals.length).padStart(2, "0")} detail="Across your life areas" icon={Target} />
            <Stat label="Completed" value={String(completed).padStart(2, "0")} detail="Every win matters" icon={Check} />
            <Stat label="Still in progress" value={String(active).padStart(2, "0")} detail="One step at a time" icon={TrendingUp} />
            <Stat label="Completion rate" value={progress + "%"} detail="Based on your resolutions" icon={Flame} />
          </div>

          <div className={`${page === "/dashboard" ? "" : "hidden"} mt-5 grid gap-5 xl:grid-cols-[1.5fr_1fr]`}>
            <section className="surface rounded-xl p-5 sm:p-6"><p className="text-[10px] font-semibold uppercase tracking-[.16em] text-gold">AT A GLANCE</p><h2 className="mt-2 font-serif text-2xl font-medium">Resolution progress</h2>
              <div className="mt-7 flex items-end justify-between"><div><span className="text-4xl font-semibold">{progress}%</span><p className="mt-1 text-xs text-muted">{completed} of {goals.length} resolutions completed</p></div><span className="text-xs text-gold">Keep moving ↗</span></div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/[.07]"><div className="h-full rounded-full bg-gradient-to-r from-[#8e7041] to-[#e7c985] transition-all" style={{ width: progress + "%" }} /></div>
              <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">{categories.slice(0, 4).map(({ name }) => <div key={name} className="rounded-xl bg-white/[.025] p-3"><p className="text-[10px] text-muted">{name}</p><p className="mt-1 text-lg">{String(goals.filter((goal) => goal.category === name).length).padStart(2, "0")}</p></div>)}</div>
            </section>
            <section className="surface rounded-xl p-5 sm:p-6"><p className="text-[10px] font-semibold uppercase tracking-[.16em] text-gold">A GENTLE REMINDER</p><h2 className="mt-2 font-serif text-2xl font-medium">Your year, your pace</h2><p className="mt-5 text-sm leading-6 text-[#c9c5bc]">Build a year that reflects what matters — not just what feels urgent.</p>
              <div className="mt-5 space-y-4">{[["Be consistent", "Show up, even when progress is quiet."], ["Stay curious", "Keep learning and asking better questions."], ["Protect your peace", "Make room for people and things that matter."]].map(([heading, copy]) => <div key={heading} className="flex gap-3"><span className="mt-1 h-1.5 w-1.5 rounded-full bg-gold" /><div><p className="text-xs font-medium">{heading}</p><p className="mt-1 text-[10px] text-muted">{copy}</p></div></div>)}</div>
            </section>
          </div>

          <div className={page === "/dashboard" || page === "/analytics" ? "" : "hidden"}><ActivityHeatmap days={activityDays} /></div>
          <div className={page === "/dashboard" || page === "/analytics" ? "" : "hidden"}><DeeperAnalytics goals={goals} habits={habits} journal={journal} reviews={reviews} /></div>
          <div className={page === "/dashboard" || page === "/calendar" ? "" : "hidden"}><CalendarTimeline events={calendarEvents} /></div>

          <section className={`${page === "/dashboard" ? "" : "hidden"} mt-5`}><div className="mb-4"><p className="text-xs text-muted">LIFE AREAS</p><h2 className="mt-1 text-lg font-semibold">Eight dimensions of growth</h2></div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{categories.map(({ name, icon: Icon, tint }) => { const count = goals.filter((goal) => goal.category === name).length; return <button key={name} onClick={() => setCategoryFilter(categoryFilter === name ? "All" : name)} className={`surface rounded-xl p-4 text-left transition hover:border-white/15 ${categoryFilter === name ? "border-gold/40 bg-gold/[.06]" : ""}`}><div className="flex items-center justify-between"><Icon size={18} className={tint} /><span className="text-[10px] text-muted">{count} goals</span></div><p className="mt-4 text-sm font-medium">{name}</p><div className="mt-3 h-1 rounded-full bg-white/[.07]"><div className="h-1 rounded-full bg-gold/70" style={{ width: goals.length ? (count / goals.length) * 100 + "%" : "0%" }} /></div></button>; })}</div>
          </section>

          <section id="resolutions" className={`${page === "/resolutions" ? "" : "hidden"} surface mt-5 rounded-2xl p-5 sm:p-6`}>
            <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs text-muted">THE PLAN</p><h2 className="mt-1 text-lg font-semibold">Your resolutions</h2></div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2"><Search size={14} className="text-muted" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search resolutions" className="w-36 bg-transparent text-xs outline-none placeholder:text-muted" /></div>
                <select aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)} className="rounded-lg border border-white/10 bg-[#101213] px-3 py-2 text-xs text-[#d5d1c8]"><option value="All">All status</option><option value="Active">Active</option><option value="Completed">Completed</option></select>
                <select aria-label="Sort resolutions" value={sortOrder} onChange={event => setSortOrder(event.target.value as typeof sortOrder)} className="rounded-lg border border-white/10 bg-[#101213] px-3 py-2 text-xs text-[#d5d1c8]"><option value="due">Sort: deadline</option><option value="priority">Sort: priority</option><option value="created">Sort: newest</option></select>
                <button onClick={()=>setShowArchived(value=>!value)} className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-[#d5d1c8]"><Archive size={13}/>{showArchived?"Show active":"Show archived"}</button>
                <button onClick={exportData} disabled={!loaded || goals.length + habits.length + journal.length + reviews.length === 0} className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-[#d5d1c8] hover:bg-white/[.05] disabled:opacity-40"><Download size={14} /> Export</button>
                <button onClick={() => importRef.current?.click()} className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-[#d5d1c8] hover:bg-white/[.05]"><Upload size={14} /> Import</button>
                <input ref={importRef} type="file" accept="application/json,.json" className="hidden" onChange={importData} />
              </div>
            </div>
            {categoryFilter !== "All" && <button onClick={() => setCategoryFilter("All")} className="mt-3 inline-flex items-center gap-2 rounded-full border border-gold/20 px-3 py-1.5 text-[10px] text-gold"><Filter size={12} /> {categoryFilter} <X size={12} /></button>}
            <div className="mt-4 divide-y divide-white/[.06]">
              {!loaded ? <p className="py-10 text-center text-sm text-muted">Loading your workspace…</p> : filtered.length ? filtered.map((goal) => <div key={goal.id} className="group flex flex-wrap items-center gap-3 py-4">
                <button onClick={() => toggleGoal(goal.id)} aria-label={goal.done ? "Mark as active" : "Mark as completed"} className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border transition ${goal.done ? "border-emerald-400 bg-emerald-400 text-black" : "border-white/20 text-transparent hover:border-gold"}`}><Check size={13} /></button>
                <div className="min-w-0 flex-1"><p className={`text-sm ${goal.done ? "text-muted line-through" : "text-[#e9e5dc]"}`}>{goal.title}</p>{goal.description && <p className="mt-1 line-clamp-2 text-xs text-muted">{goal.description}</p>}<p className="mt-1 text-[10px] text-muted">{goal.category} · Due {formatDate(goal.due)}{goal.archived?" · Archived":""}</p><div className="mt-2 h-1 max-w-40 overflow-hidden rounded-full bg-white/[.07]"><div className="h-full bg-emerald-400" style={{width:`${goal.done?100:(goal.milestones?.length?Math.round(goal.milestones.filter(step=>step.done).length/goal.milestones.length*100):0)}%`}}/></div><p className="mt-1 text-[9px] text-muted">{goal.done?100:(goal.milestones?.length?Math.round(goal.milestones.filter(step=>step.done).length/goal.milestones.length*100):0)}% progress from subtasks</p></div>
                <span className="rounded-md bg-white/[.05] px-2 py-1 text-[10px] text-muted">{goal.priority}</span>
                <button onClick={() => setExpandedId(expandedId === goal.id ? null : goal.id)} aria-expanded={expandedId === goal.id} className="inline-flex items-center gap-1 rounded-lg px-2 py-2 text-[10px] text-muted hover:bg-white/[.05]"><ListChecks size={14} /> {(goal.milestones ?? []).filter((step) => step.done).length}/{(goal.milestones ?? []).length} <span className="hidden sm:inline">milestones</span>{expandedId === goal.id ? <ChevronDown size={13} /> : <ChevronRight size={13} />}</button>
                <div className="flex items-center gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100"><button onClick={() => archiveGoal(goal.id)} aria-label={goal.archived ? `Restore ${goal.title}` : `Archive ${goal.title}`} title={goal.archived ? "Restore" : "Archive"} className="rounded-lg p-2 text-muted hover:text-gold"><Archive size={14} /></button><button onClick={() => openEdit(goal)} aria-label={`Edit ${goal.title}`} className="rounded-lg p-2 text-muted hover:bg-white/[.06] hover:text-white"><Pencil size={14} /></button><button onClick={() => deleteGoal(goal.id)} aria-label={`Delete ${goal.title}`} className="rounded-lg p-2 text-muted hover:bg-rose-400/10 hover:text-rose-300"><Trash2 size={14} /></button></div>
                {expandedId === goal.id && <div className="w-full pl-9"><div className="mb-2 flex items-center justify-between"><p className="text-[10px] font-semibold uppercase tracking-[.16em] text-muted">Milestones & subtasks</p><span className="text-[10px] text-muted">{(goal.milestones ?? []).length ? Math.round(((goal.milestones ?? []).filter((step) => step.done).length / (goal.milestones ?? []).length) * 100) : 0}% complete</span></div>
                  {(goal.milestones ?? []).map((step) => <div key={step.id} className="flex items-center gap-2 py-2"><button onClick={() => toggleMilestone(goal.id, step.id)} aria-label={step.done ? "Reopen milestone" : "Complete milestone"} className={`grid h-4 w-4 place-items-center rounded border ${step.done ? "border-emerald-400 bg-emerald-400 text-black" : "border-white/20 text-transparent"}`}><Check size={10} /></button><span className={`flex-1 text-xs ${step.done ? "text-muted line-through" : "text-[#d5d1c8]"}`}>{step.title}{step.deadline&&<span className="ml-2 text-[9px] text-gold">Due {formatDate(step.deadline)}</span>}</span><button onClick={() => removeMilestone(goal.id, step.id)} aria-label={`Remove milestone ${step.title}`} className="p-1 text-muted hover:text-rose-300"><X size={12} /></button></div>)}
                  <form onSubmit={(event) => { event.preventDefault(); addMilestone(goal.id); }} className="mt-2 flex gap-2"><input value={expandedId === goal.id ? milestoneDraft : ""} onChange={(event) => setMilestoneDraft(event.target.value)} maxLength={100} placeholder="Add a smaller step…" className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-xs outline-none focus:border-gold/50" /><input aria-label="Milestone deadline" type="date" value={milestoneDueDraft} onChange={event => setMilestoneDueDraft(event.target.value)} className="w-32 rounded-lg border border-white/10 bg-black/20 px-2 py-2 text-[10px] text-[#d5d1c8]" /><button type="submit" className="rounded-lg border border-gold/20 px-3 py-2 text-xs text-gold hover:bg-gold/[.06]"><Plus size={13} /></button></form>
                </div>}
              </div>) : <div className="py-10 text-center"><div className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-white/[.04] text-muted"><Archive size={19} /></div><p className="mt-3 text-sm font-medium">{goals.length ? "No matching resolutions" : "Your year starts here"}</p><p className="mt-1 text-xs text-muted">{goals.length ? "Try another search or filter." : "Add your first resolution and start shaping your 2027."}</p>{!goals.length && <button onClick={openCreate} className="mt-4 rounded-xl bg-gold px-4 py-2.5 text-xs font-semibold text-[#17130b]">Create your first resolution</button>}</div>}
            </div>
            <p className="mt-3 text-[10px] text-muted">Your workspace is saved securely to your Project 365 account.</p>
          </section>

          <section id="habits" className={`${page === "/habits" ? "" : "hidden"} surface mt-5 rounded-2xl p-5 sm:p-6`}>
            <p className="text-xs text-muted">CONSISTENCY BUILDER</p><h2 className="mt-1 text-lg font-semibold">Habits</h2>
            <form onSubmit={addHabit} className="mt-4 flex flex-col gap-2 sm:flex-row"><input required maxLength={80} value={habitName} onChange={e=>setHabitName(e.target.value)} placeholder="e.g. Read for 20 minutes" className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/20 px-3 py-3 text-sm outline-none focus:border-gold/50"/><select value={habitFrequency} onChange={e=>setHabitFrequency(e.target.value as "Daily"|"Weekly")} className="rounded-lg border border-white/10 bg-[#101213] px-3 py-3 text-sm"><option>Daily</option><option>Weekly</option></select><button className="rounded-lg bg-gold px-4 py-3 text-sm font-semibold text-black">Add habit</button></form>
            {habitFrequency === "Weekly" && <div className="mt-3 flex flex-wrap gap-2">{weekdayLabels.map((day,index)=><button type="button" key={day} onClick={()=>setHabitDays(ds=>ds.includes(index)?ds.filter(d=>d!==index):[...ds,index])} className={`rounded-lg border px-3 py-2 text-xs ${habitDays.includes(index)?"border-gold/40 bg-gold/10 text-gold":"border-white/10 text-muted"}`}>{day}</button>)}</div>}
            <div className="mt-4 divide-y divide-white/[.06]">{habits.length ? habits.map(habit=>{const today=localDateKey();const checked=habit.logs.includes(today);const scheduled=isHabitScheduledOn(habit);return <div key={habit.id} className="flex items-center gap-3 py-3"><button onClick={()=>toggleHabit(habit)} disabled={!scheduled} aria-label={checked?"Undo today's check-in":scheduled?"Check in today":"Not scheduled today"} title={!scheduled?"Not scheduled today":checked?"Undo today's check-in":"Check in today"} className={`grid h-7 w-7 place-items-center rounded-full border disabled:cursor-not-allowed disabled:opacity-30 ${checked?"border-emerald-400 bg-emerald-400 text-black":"border-white/20 text-transparent"}`}><Check size={14}/></button><div className="min-w-0 flex-1"><p className="text-sm">{habit.name}</p><p className="mt-1 text-[10px] text-muted">{habit.frequency} · {habit.frequency==="Daily"?"Every day":habit.days.map(d=>weekdayLabels[d]).join(", ")}{!scheduled?" · Not scheduled today":""}</p><div className="mt-2 flex items-center gap-1.5">{Array.from({length:7},(_,offset)=>{const date=new Date();date.setDate(date.getDate()-(6-offset));const key=localDateKey(date);const done=habit.logs.includes(key);const day=weekdayLabels[date.getDay()].slice(0,1);return <button type="button" key={key} onClick={()=>toggleHabitDate(habit.id,key)} title={`${key}: ${done?"completed":"not completed"}`} aria-label={`${done?"Undo":"Log"} ${habit.name} for ${key}`} className={`grid h-6 w-6 place-items-center rounded-md border text-[9px] ${done?"border-emerald-400/40 bg-emerald-400/15 text-emerald-300":"border-white/10 text-muted hover:border-gold/40"}`}>{done?"✓":day}</button>})}<span className="ml-1 text-[9px] text-muted">Last 7 days</span></div></div><span className="text-xs text-gold"><Flame size={13} className="mr-1 inline"/> {calculateHabitStreak(habit)} scheduled-day streak</span><button onClick={()=>renameHabit(habit)} aria-label={`Rename ${habit.name}`} title="Rename habit" className="p-2 text-muted hover:text-gold"><Pencil size={14}/></button><button onClick={()=>setHabits(items=>items.filter(x=>x.id!==habit.id))} aria-label={`Delete ${habit.name}`} className="p-2 text-muted hover:text-rose-300"><Trash2 size={14}/></button></div>}) : <p className="py-8 text-center text-xs text-muted">Create a habit to start tracking your consistency.</p>}</div>
          </section>
          <section id="journal" className={`${page === "/journal" ? "" : "hidden"} surface mt-5 rounded-2xl p-5 sm:p-6`}>
            <p className="text-xs text-muted">PRIVATE NOTES</p><h2 className="mt-1 text-lg font-semibold">Journal</h2>
            <form onSubmit={addJournal} className="mt-4 space-y-3"><input value={journalTitle} onChange={e=>setJournalTitle(e.target.value)} maxLength={120} placeholder="Entry title (optional)" className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-3 text-sm outline-none"/><textarea required rows={4} maxLength={10000} value={journalContent} onChange={e=>setJournalContent(e.target.value)} placeholder="What's on your mind today?" className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-3 text-sm outline-none"/><div className="flex flex-wrap items-center justify-between gap-3"><select value={journalMood} onChange={e=>setJournalMood(e.target.value)} className="rounded-lg border border-white/10 bg-[#101213] px-3 py-2 text-xs"><option>Great</option><option>Good</option><option>Okay</option><option>Low</option><option>Stressed</option></select><button className="rounded-lg bg-gold px-4 py-2.5 text-xs font-semibold text-black">Save entry</button></div></form>
            <div className="mt-5 grid gap-2 sm:grid-cols-[1fr_auto]"><input value={journalQuery} onChange={e=>setJournalQuery(e.target.value)} placeholder="Search journal entries" className="rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-xs outline-none focus:border-gold/50"/><input aria-label="Filter journal by date" type="date" value={journalDate} onChange={e=>setJournalDate(e.target.value)} className="rounded-lg border border-white/10 bg-[#101213] px-3 py-2.5 text-xs text-[#d5d1c8]"/></div>
            <div className="mt-5 space-y-3">{visibleJournal.map(entry=><article key={entry.id} className="rounded-xl border border-white/[.07] bg-white/[.02] p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-medium">{entry.title}</p><p className="mt-1 text-[10px] text-muted">{new Date(entry.date).toLocaleString()} · {entry.mood}</p></div><div className="flex items-center gap-3"><button onClick={()=>editJournal(entry)} aria-label="Edit journal entry" className="text-muted hover:text-gold"><Pencil size={14}/></button><button onClick={()=>setJournal(items=>items.filter(x=>x.id!==entry.id))} aria-label="Delete journal entry" className="text-muted hover:text-rose-300"><Trash2 size={14}/></button></div></div><p className="mt-3 whitespace-pre-wrap text-xs leading-6 text-[#c9c5bc]">{entry.content}</p></article>)}</div>
            {!visibleJournal.length && <p className="py-5 text-center text-xs text-muted">{journal.length ? "No entries match those filters." : "Your entries are saved to your private cloud workspace and included in backups."}</p>}
          </section>
          <section id="reviews" className={`${page === "/reviews" ? "" : "hidden"} surface mt-5 rounded-2xl p-5 sm:p-6`}>
            <p className="text-xs text-muted">PAUSE · REFLECT · ADJUST</p><h2 className="mt-1 text-lg font-semibold">Reviews</h2>
            <form onSubmit={addReview} className="mt-4 space-y-3"><div className="flex flex-wrap gap-2"><select value={reviewPeriod} onChange={e=>setReviewPeriod(e.target.value)} className="rounded-lg border border-white/10 bg-[#101213] px-3 py-2 text-xs"><option>Weekly</option><option>Monthly</option><option>Quarterly</option><option>Yearly</option></select><select value={reviewRating} onChange={e=>setReviewRating(Number(e.target.value))} className="rounded-lg border border-white/10 bg-[#101213] px-3 py-2 text-xs">{[1,2,3,4,5].map(n=><option key={n} value={n}>{reviewPeriod} rating: {n}/5</option>)}</select></div><textarea value={reviewWins} onChange={e=>setReviewWins(e.target.value)} rows={2} placeholder="What went well?" className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-3 text-sm outline-none"/><textarea value={reviewLessons} onChange={e=>setReviewLessons(e.target.value)} rows={2} placeholder="What did you learn?" className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-3 text-sm outline-none"/><textarea value={reviewNext} onChange={e=>setReviewNext(e.target.value)} rows={2} placeholder="What will you do next?" className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-3 text-sm outline-none"/><button className="rounded-lg bg-gold px-4 py-2.5 text-xs font-semibold text-black">Save review</button></form>
            <div className="mt-5 space-y-3">{reviews.map(review=><article key={review.id} className="rounded-xl border border-white/[.07] p-4"><div className="flex justify-between gap-3"><p className="text-sm font-medium">{review.period} reflection · {review.rating}/5</p><button onClick={()=>setReviews(items=>items.filter(x=>x.id!==review.id))} aria-label="Delete review" className="text-muted hover:text-rose-300"><Trash2 size={14}/></button></div><p className="mt-1 text-[10px] text-muted">{new Date(review.date).toLocaleDateString()}</p>{review.wins&&<p className="mt-3 text-xs"><span className="text-gold">Wins:</span> {review.wins}</p>}{review.lessons&&<p className="mt-2 text-xs"><span className="text-gold">Lessons:</span> {review.lessons}</p>}{review.nextSteps&&<p className="mt-2 text-xs"><span className="text-gold">Next:</span> {review.nextSteps}</p>}</article>)}</div>
          </section>

          <footer id="coming-next" className="flex flex-wrap justify-between gap-2 py-8 text-[10px] text-muted"><span>PROJECT 365 · OPEN SOURCE</span><span>365 days. Your direction.</span></footer>
        </section>
      </div>

      {modalOpen && <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm">
        <form onSubmit={saveGoal} className="surface my-8 w-full max-w-lg rounded-2xl bg-[#111315] p-6 shadow-2xl">
          <div className="flex items-center justify-between"><div><p className="text-[10px] uppercase tracking-[.2em] text-gold">{editingId ? "Refine your commitment" : "Make a commitment"}</p><h2 className="mt-1 text-xl font-semibold">{editingId ? "Edit resolution" : "New resolution"}</h2></div><button type="button" onClick={() => setModalOpen(false)} className="rounded-lg p-2 text-muted" aria-label="Close"><X size={18} /></button></div>
          <label className="mt-6 block text-xs text-muted">What do you want to achieve?<input autoFocus required maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Read one book every month" className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none focus:border-gold/60" /></label>
          <label className="mt-4 block text-xs text-muted">Why does this matter? <span className="text-muted/70">(optional)</span><textarea maxLength={500} rows={3} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Add a little context or describe what success looks like…" className="mt-2 w-full resize-y rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none focus:border-gold/60" /></label>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="text-xs text-muted">Life area<select value={category} onChange={(event) => setCategory(event.target.value as Category)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#090a0b] px-3 py-3 text-sm text-white">{categories.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}</select></label>
            <label className="text-xs text-muted">Target date<input type="date" min="2027-01-01" max="2027-12-31" value={due} onChange={(event) => setDue(event.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#090a0b] px-3 py-3 text-sm text-white" /></label>
            <label className="text-xs text-muted sm:col-span-2">Priority<select value={priority} onChange={(event) => setPriority(event.target.value as Priority)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#090a0b] px-3 py-3 text-sm text-white"><option>High</option><option>Medium</option><option>Low</option></select></label>
          </div>
          <div className="mt-6 flex justify-end gap-2"><button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-white/10 px-4 py-3 text-sm text-muted">Cancel</button><button type="submit" className="rounded-xl bg-gold px-5 py-3 text-sm font-semibold text-[#17130b]">{editingId ? "Save changes" : "Add resolution"}</button></div>
        </form>
      </div>}
    </main>
  );
}

function Stat({ label, value, detail, icon: Icon }: { label: string; value: string; detail: string; icon: typeof Target }) {
  return <div className="surface rounded-2xl p-4"><div className="flex items-center justify-between"><span className="text-xs text-muted">{label}</span><Icon size={17} className="text-gold" /></div><p className="mt-4 text-3xl font-semibold">{value}</p><p className="mt-1 text-[10px] text-muted">{detail}</p></div>;
}
