"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { RotateCcw, X } from "lucide-react";
import AuthScreen from "@/components/auth-screen";
import ConflictModal, { type ConflictSummary } from "@/components/workspace/ConflictModal";
import ConfirmModal from "@/components/workspace/ConfirmModal";
import CommandPalette from "@/components/workspace/CommandPalette";
import ResolutionModal from "@/components/workspace/ResolutionModal";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import {
  OfflineWorkspaceConflictError,
  forceSyncLocalOverCloud,
  readOfflineWorkspace,
  replaceOfflineWorkspaceFromCloud,
  syncOfflineWorkspace,
  writeOfflineWorkspace,
} from "@/lib/offline-workspace";
import { isHabitScheduledOn, isValidDateKey, localDateKey } from "@/lib/habits";
import {
  buildWorkspaceBackup,
  parseWorkspaceBackup,
  recoverWorkspace,
} from "@/lib/workspace-schema";
import type {
  Category,
  Goal,
  Habit,
  JournalEntry,
  Priority,
  Review,
  WorkspaceData,
} from "@/lib/workspace-types";

export type SaveState = "saved" | "saving" | "offline" | "error" | "conflict";
export type ThemeMode = "dark" | "paper";

type ToastState = {
  id: number;
  message: string;
  onUndo?: () => void;
};

type PendingImport =
  | { kind: "legacy-goals"; resolutions: Goal[] }
  | { kind: "full"; data: WorkspaceData };

type WorkspaceContextValue = {
  user: User;
  loaded: boolean;
  saveState: SaveState;
  theme: ThemeMode;
  toggleTheme: () => void;
  setNotice: (value: string, onUndo?: () => void) => void;
  goals: Goal[];
  habits: Habit[];
  journal: JournalEntry[];
  reviews: Review[];
  categoryFilter: Category | "All";
  setCategoryFilter: (value: Category | "All") => void;
  openCreateResolution: () => void;
  openEditResolution: (goal: Goal) => void;
  toggleGoal: (id: string) => void;
  archiveGoal: (id: string) => void;
  deleteGoal: (id: string) => void;
  addMilestone: (goalId: string, title: string, deadline: string) => void;
  toggleMilestone: (goalId: string, milestoneId: string) => void;
  removeMilestone: (goalId: string, milestoneId: string) => void;
  moveMilestone: (goalId: string, milestoneId: string, direction: "up" | "down") => void;
  addHabit: (
    name: string,
    frequency: "Daily" | "Weekly",
    days: number[],
    options?: { weeklyTarget?: number; goalId?: string },
  ) => boolean;
  renameHabit: (id: string, name: string) => void;
  deleteHabit: (id: string) => void;
  toggleHabitDate: (habitId: string, date: string) => void;
  addJournal: (title: string, content: string, mood: string) => void;
  updateJournal: (id: string, title: string, content: string, mood: string) => void;
  deleteJournal: (id: string) => void;
  addReview: (period: string, wins: string, lessons: string, nextSteps: string, rating: number) => void;
  deleteReview: (id: string) => void;
  exportData: () => void;
  importBackupFile: (file: File) => Promise<void>;
  openConflictResolver: () => Promise<void>;
  openCommandPalette: () => void;
  signOut: () => Promise<void>;
};

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function countItems(data: WorkspaceData) {
  return {
    resolutions: data.resolutions.length,
    habits: data.habits.length,
    journal: data.journal.length,
    reviews: data.reviews.length,
  };
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used inside WorkspaceProvider.");
  return ctx;
}

export default function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [theme, setTheme] = useState<ThemeMode>("dark");
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastIdRef = useRef(0);

  const [goals, setGoals] = useState<Goal[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [journal, setJournal] = useState<JournalEntry[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<Category | "All">("All");

  const [resolutionModalOpen, setResolutionModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [pendingImport, setPendingImport] = useState<PendingImport | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const [conflictOpen, setConflictOpen] = useState(false);
  const [conflictBusy, setConflictBusy] = useState(false);
  const [conflictSummary, setConflictSummary] = useState<ConflictSummary | null>(null);

  // Refs used to flush unsaved changes immediately on pagehide/visibilitychange.
  const latestSnapshotRef = useRef<WorkspaceData>({ resolutions: [], habits: [], journal: [], reviews: [] });
  const dirtyRef = useRef(false);
  const skipNextSaveRef = useRef(false);
  const userRef = useRef<User | null>(null);
  const loadedRef = useRef(false);
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const saved = document.documentElement.getAttribute("data-theme");
    if (saved === "paper" || saved === "dark") setTheme(saved);
  }, []);

  // Global Cmd+K / Ctrl+K shortcut for quick navigation and actions.
  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((current) => {
      const next: ThemeMode = current === "dark" ? "paper" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try {
        window.localStorage.setItem("project-365:theme", next);
      } catch {
        // Ignore storage errors in restricted contexts.
      }
      return next;
    });
  }, []);

  const setNotice = useCallback((message: string, onUndo?: () => void) => {
    if (!message) {
      setToast(null);
      return;
    }
    toastIdRef.current += 1;
    setToast({ id: toastIdRef.current, message, onUndo });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const ms = toast.onUndo ? 6500 : 4500;
    const timer = window.setTimeout(() => {
      setToast((current) => (current?.id === toast.id ? null : current));
    }, ms);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    latestSnapshotRef.current = { resolutions: goals, habits, journal, reviews };
  }, [goals, habits, journal, reviews]);

  useEffect(() => { userRef.current = user; }, [user]);
  useEffect(() => { loadedRef.current = loaded; }, [loaded]);

  const applyWorkspace = useCallback((raw: unknown) => {
    const recovered = recoverWorkspace(raw);
    skipNextSaveRef.current = true;
    setGoals(recovered.data.resolutions);
    setHabits(recovered.data.habits);
    setJournal(recovered.data.journal);
    setReviews(recovered.data.reviews);
    latestSnapshotRef.current = recovered.data;
    dirtyRef.current = false;
    if (recovered.droppedCount > 0) {
      setNotice(
        `Recovered your workspace, skipping ${recovered.droppedCount} unreadable ${
          recovered.droppedCount === 1 ? "item" : "items"
        } in ${recovered.droppedSections.join(", ")}.`,
      );
    }
  }, [setNotice]);

  const openConflictResolver = useCallback(async () => {
    if (!user || !supabase) return;
    let localUpdatedAt: string | null = null;
    try {
      const local = await readOfflineWorkspace<WorkspaceData>(user.id);
      localUpdatedAt = local?.updatedAt ?? null;
    } catch {
      // Proceed with in-memory snapshot summary
    }

    let cloudUpdatedAt: string | null = null;
    let cloudCounts: ConflictSummary["cloudCounts"] = null;
    if (navigator.onLine) {
      const { data } = await supabase
        .from("workspaces")
        .select("data, updated_at")
        .eq("user_id", user.id)
        .maybeSingle();
      if (data) {
        cloudUpdatedAt = data.updated_at as string;
        cloudCounts = countItems(recoverWorkspace(data.data).data);
      }
    }

    setConflictSummary({
      localUpdatedAt,
      cloudUpdatedAt,
      localCounts: countItems(latestSnapshotRef.current),
      cloudCounts,
    });
    setConflictOpen(true);
  }, [user, supabase]);

  const persistSnapshot = useCallback(
    async (snapshot: WorkspaceData, targetUser: User) => {
      if (!supabase) return;
      try {
        await writeOfflineWorkspace(targetUser.id, snapshot);
        dirtyRef.current = false;
        if (!navigator.onLine) {
          setSaveState("offline");
          return;
        }
        await syncOfflineWorkspace(targetUser.id, supabase);
        setSaveState("saved");
      } catch (error) {
        if (error instanceof OfflineWorkspaceConflictError) {
          setSaveState("conflict");
          setNotice("Another device changed this workspace while you were offline.");
          void openConflictResolver();
          return;
        }
        setSaveState(navigator.onLine ? "error" : "offline");
        setNotice("Saved locally. Cloud sync will retry automatically.");
      }
    },
    [supabase, openConflictResolver, setNotice],
  );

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
        setConflictOpen(false);
      }
    });
    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, [supabase, setNotice]);

  useEffect(() => {
    if (!supabase || !user) return;
    let active = true;
    setLoaded(false);
    setLoadError("");

    const loadWorkspace = async () => {
      let local = null;
      try {
        local = await readOfflineWorkspace<WorkspaceData>(user.id);
      } catch {
        // Cloud access still works when IndexedDB is unavailable.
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
            if (!active) return;
            if (error instanceof OfflineWorkspaceConflictError) {
              setSaveState("conflict");
              setNotice("Another device has newer workspace changes.");
              void openConflictResolver();
            } else {
              setSaveState(navigator.onLine ? "error" : "offline");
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
          setNotice("Showing your saved copy on this device.");
        } else {
          setLoadError(error.message);
        }
        return;
      }

      const workspace = data?.data ?? { resolutions: [], habits: [], journal: [], reviews: [] };
      const recovered = recoverWorkspace(workspace);
      applyWorkspace(workspace);
      try {
        await replaceOfflineWorkspaceFromCloud(user.id, recovered.data, data?.updated_at ?? null);
      } catch {
        setNotice("Workspace loaded, but offline caching is unavailable.");
      }
      if (active) {
        setLoaded(true);
        setSaveState("saved");
      }
    };

    void loadWorkspace();
    return () => { active = false; };
  }, [supabase, user, retryCount, applyWorkspace, openConflictResolver, setNotice]);

  useEffect(() => {
    if (!loaded || !user || !supabase) return;
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }

    dirtyRef.current = true;
    setSaveState(navigator.onLine ? "saving" : "offline");
    const snapshot = { resolutions: goals, habits, journal, reviews };
    const timer = window.setTimeout(() => {
      saveTimerRef.current = null;
      void persistSnapshot(snapshot, user);
    }, 300);
    saveTimerRef.current = timer;

    return () => {
      window.clearTimeout(timer);
      if (saveTimerRef.current === timer) saveTimerRef.current = null;
    };
  }, [goals, habits, journal, reviews, loaded, user, supabase, persistSnapshot]);

  useEffect(() => {
    const flushNow = () => {
      if (!dirtyRef.current || !loadedRef.current || !userRef.current) return;
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      dirtyRef.current = false;
      void writeOfflineWorkspace(userRef.current.id, latestSnapshotRef.current).catch(() => {});
    };
    const handleVisibility = () => {
      if (document.visibilityState === "hidden") flushNow();
    };
    window.addEventListener("pagehide", flushNow);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.removeEventListener("pagehide", flushNow);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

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
        if (error instanceof OfflineWorkspaceConflictError) {
          setSaveState("conflict");
          setNotice("Another device has newer workspace changes.");
          void openConflictResolver();
        } else {
          setSaveState("error");
        }
      }
    };
    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, [loaded, user, supabase, openConflictResolver, setNotice]);

  const exportData = useCallback(() => {
    const payload = buildWorkspaceBackup(latestSnapshotRef.current);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `project-365-backup-${localDateKey()}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice("Backup exported.");
  }, [setNotice]);

  const resolveConflictKeepLocal = useCallback(async () => {
    if (!user || !supabase) return;
    setConflictBusy(true);
    try {
      await writeOfflineWorkspace(user.id, latestSnapshotRef.current);
      await forceSyncLocalOverCloud(user.id, supabase);
      setSaveState("saved");
      setConflictOpen(false);
      setNotice("Kept this device's copy and synced it to the cloud.");
    } catch (error) {
      setNotice(
        error instanceof OfflineWorkspaceConflictError
          ? "The cloud workspace changed again. Please review and try again."
          : "Could not sync right now. Your local copy is still safe.",
      );
    } finally {
      setConflictBusy(false);
    }
  }, [user, supabase, setNotice]);

  const resolveConflictUseCloud = useCallback(async () => {
    if (!user || !supabase) return;
    setConflictBusy(true);
    try {
      const { data, error } = await supabase
        .from("workspaces")
        .select("data, updated_at")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) throw error;
      const recovered = recoverWorkspace(data?.data ?? { resolutions: [], habits: [], journal: [], reviews: [] });
      await replaceOfflineWorkspaceFromCloud(user.id, recovered.data, data?.updated_at ?? null);
      applyWorkspace(recovered.data);
      setSaveState("saved");
      setConflictOpen(false);
      setNotice("Loaded the latest cloud version.");
    } catch {
      setNotice("Could not download the cloud version right now.");
    } finally {
      setConflictBusy(false);
    }
  }, [user, supabase, applyWorkspace, setNotice]);

  const openCreateResolution = useCallback(() => {
    setEditingGoal(null);
    setResolutionModalOpen(true);
  }, []);

  const openEditResolution = useCallback((goal: Goal) => {
    setEditingGoal(goal);
    setResolutionModalOpen(true);
  }, []);

  const saveResolution = useCallback(
    (values: { title: string; description: string; category: Category; due: string; priority: Priority }) => {
      if (editingGoal) {
        setGoals((items) =>
          items.map((item) => (item.id === editingGoal.id ? { ...item, ...values } : item)),
        );
        setNotice("Resolution updated.");
      } else {
        const next: Goal = {
          id: crypto.randomUUID(),
          ...values,
          done: false,
          createdAt: new Date().toISOString(),
          milestones: [],
        };
        setGoals((items) => [next, ...items]);
        setNotice("Resolution added.");
      }
      setEditingGoal(null);
    },
    [editingGoal, setNotice],
  );

  const toggleGoal = useCallback(
    (id: string) => {
      const previous = latestSnapshotRef.current.resolutions.find((item) => item.id === id);
      if (!previous) return;
      const markingDone = !previous.done;
      setGoals((items) =>
        items.map((item) =>
          item.id === id
            ? { ...item, done: markingDone, completedAt: markingDone ? new Date().toISOString() : undefined }
            : item,
        ),
      );
      setNotice(
        markingDone ? `Completed “${previous.title}”.` : `Reopened “${previous.title}”.`,
        () => {
          setGoals((items) => items.map((item) => (item.id === id ? previous : item)));
        },
      );
    },
    [setNotice],
  );

  const archiveGoal = useCallback(
    (id: string) => {
      const previous = latestSnapshotRef.current.resolutions.find((item) => item.id === id);
      if (!previous) return;
      const nextArchived = !previous.archived;
      setGoals((items) => items.map((goal) => (goal.id === id ? { ...goal, archived: nextArchived } : goal)));
      setNotice(nextArchived ? "Resolution archived." : "Resolution restored.", () => {
        setGoals((items) => items.map((goal) => (goal.id === id ? previous : goal)));
      });
    },
    [setNotice],
  );

  const deleteGoal = useCallback(
    (id: string) => {
      const previousList = latestSnapshotRef.current.resolutions;
      const index = previousList.findIndex((item) => item.id === id);
      if (index === -1) return;
      const removed = previousList[index];
      setGoals((items) => items.filter((item) => item.id !== id));
      setNotice(`Deleted “${removed.title}”.`, () => {
        setGoals((items) => {
          if (items.some((x) => x.id === removed.id)) return items;
          const copy = [...items];
          copy.splice(Math.min(index, copy.length), 0, removed);
          return copy;
        });
      });
    },
    [setNotice],
  );

  const addMilestone = useCallback(
    (goalId: string, rawTitle: string, deadline: string) => {
      const cleanTitle = rawTitle.trim();
      if (!cleanTitle) return;
      setGoals((items) =>
        items.map((goal) =>
          goal.id === goalId
            ? {
                ...goal,
                milestones: [
                  ...(goal.milestones ?? []),
                  {
                    id: crypto.randomUUID(),
                    title: cleanTitle,
                    done: false,
                    ...(deadline ? { deadline } : {}),
                  },
                ],
              }
            : goal,
        ),
      );
      setNotice("Step added.");
    },
    [setNotice],
  );

  const toggleMilestone = useCallback((goalId: string, milestoneId: string) => {
    setGoals((items) =>
      items.map((goal) =>
        goal.id === goalId
          ? {
              ...goal,
              milestones: (goal.milestones ?? []).map((step) =>
                step.id === milestoneId ? { ...step, done: !step.done } : step,
              ),
            }
          : goal,
      ),
    );
  }, []);

  const removeMilestone = useCallback(
    (goalId: string, milestoneId: string) => {
      const goal = latestSnapshotRef.current.resolutions.find((g) => g.id === goalId);
      const index = goal?.milestones.findIndex((s) => s.id === milestoneId) ?? -1;
      if (!goal || index === -1) return;
      const removed = goal.milestones[index];
      setGoals((items) =>
        items.map((g) =>
          g.id === goalId
            ? { ...g, milestones: (g.milestones ?? []).filter((step) => step.id !== milestoneId) }
            : g,
        ),
      );
      setNotice("Step removed.", () => {
        setGoals((items) =>
          items.map((g) => {
            if (g.id !== goalId) return g;
            if (g.milestones.some((s) => s.id === removed.id)) return g;
            const copy = [...g.milestones];
            copy.splice(Math.min(index, copy.length), 0, removed);
            return { ...g, milestones: copy };
          }),
        );
      });
    },
    [setNotice],
  );

  const moveMilestone = useCallback((goalId: string, milestoneId: string, direction: "up" | "down") => {
    setGoals((items) =>
      items.map((goal) => {
        if (goal.id !== goalId) return goal;
        const list = [...(goal.milestones ?? [])];
        const index = list.findIndex((step) => step.id === milestoneId);
        const target = direction === "up" ? index - 1 : index + 1;
        if (index === -1 || target < 0 || target >= list.length) return goal;
        const [item] = list.splice(index, 1);
        list.splice(target, 0, item);
        return { ...goal, milestones: list };
      }),
    );
  }, []);

  const addHabit = useCallback(
    (
      rawName: string,
      frequency: "Daily" | "Weekly",
      days: number[],
      options?: { weeklyTarget?: number; goalId?: string },
    ) => {
      const name = rawName.trim();
      if (!name) return false;
      const weeklyTarget =
        frequency === "Weekly" && options?.weeklyTarget
          ? Math.min(7, Math.max(1, Math.round(options.weeklyTarget)))
          : undefined;
      if (frequency === "Weekly" && !weeklyTarget && days.length === 0) {
        setNotice("Choose at least one day or set a weekly target.");
        return false;
      }
      const next: Habit = {
        id: crypto.randomUUID(),
        name,
        frequency,
        days:
          frequency === "Daily" || weeklyTarget
            ? [0, 1, 2, 3, 4, 5, 6]
            : [...new Set(days)].sort((a, b) => a - b),
        ...(weeklyTarget ? { weeklyTarget } : {}),
        ...(options?.goalId ? { goalId: options.goalId } : {}),
        logs: [],
        createdAt: new Date().toISOString(),
      };
      setHabits((items) => [next, ...items]);
      setNotice("Habit added.");
      return true;
    },
    [setNotice],
  );

  const renameHabit = useCallback(
    (id: string, rawName: string) => {
      const name = rawName.trim().slice(0, 80);
      if (!name) return;
      setHabits((items) => items.map((item) => (item.id === id ? { ...item, name } : item)));
      setNotice("Habit renamed.");
    },
    [setNotice],
  );

  const deleteHabit = useCallback(
    (id: string) => {
      const previousList = latestSnapshotRef.current.habits;
      const index = previousList.findIndex((item) => item.id === id);
      if (index === -1) return;
      const removed = previousList[index];
      setHabits((items) => items.filter((item) => item.id !== id));
      setNotice(`Deleted “${removed.name}”.`, () => {
        setHabits((items) => {
          if (items.some((x) => x.id === removed.id)) return items;
          const copy = [...items];
          copy.splice(Math.min(index, copy.length), 0, removed);
          return copy;
        });
      });
    },
    [setNotice],
  );

  const toggleHabitDate = useCallback(
    (habitId: string, date: string) => {
      const today = localDateKey();
      if (!isValidDateKey(date) || date > today) {
        setNotice("Future dates cannot be checked in yet.");
        return;
      }
      const [year, month, day] = date.split("-").map(Number);
      const targetDate = new Date(year, month - 1, day);
      const habit = habits.find((item) => item.id === habitId);
      if (!habit || !isHabitScheduledOn(habit, targetDate)) {
        setNotice("This habit isn't scheduled for that day.");
        return;
      }
      setHabits((items) =>
        items.map((item) =>
          item.id === habitId
            ? {
                ...item,
                logs: item.logs.includes(date)
                  ? item.logs.filter((value) => value !== date)
                  : [...item.logs, date],
              }
            : item,
        ),
      );
    },
    [habits, setNotice],
  );

  const addJournal = useCallback(
    (title: string, content: string, mood: string) => {
      const cleanContent = content.trim();
      if (!cleanContent) return;
      setJournal((items) => [
        {
          id: crypto.randomUUID(),
          title: title.trim() || "Untitled entry",
          content: cleanContent,
          mood,
          date: new Date().toISOString(),
        },
        ...items,
      ]);
      setNotice("Entry saved.");
    },
    [setNotice],
  );

  const updateJournal = useCallback(
    (id: string, title: string, content: string, mood: string) => {
      const cleanContent = content.trim();
      if (!cleanContent) return;
      setJournal((items) =>
        items.map((item) =>
          item.id === id
            ? { ...item, title: title.trim() || "Untitled entry", content: cleanContent, mood }
            : item,
        ),
      );
      setNotice("Entry updated.");
    },
    [setNotice],
  );

  const deleteJournal = useCallback(
    (id: string) => {
      const previousList = latestSnapshotRef.current.journal;
      const index = previousList.findIndex((item) => item.id === id);
      if (index === -1) return;
      const removed = previousList[index];
      setJournal((items) => items.filter((item) => item.id !== id));
      setNotice("Journal entry deleted.", () => {
        setJournal((items) => {
          if (items.some((x) => x.id === removed.id)) return items;
          const copy = [...items];
          copy.splice(Math.min(index, copy.length), 0, removed);
          return copy;
        });
      });
    },
    [setNotice],
  );

  const addReview = useCallback(
    (period: string, wins: string, lessons: string, nextSteps: string, rating: number) => {
      setReviews((items) => [
        {
          id: crypto.randomUUID(),
          period,
          wins: wins.trim(),
          lessons: lessons.trim(),
          nextSteps: nextSteps.trim(),
          rating,
          date: new Date().toISOString(),
        },
        ...items,
      ]);
      setNotice(`${period} review saved.`);
    },
    [setNotice],
  );

  const deleteReview = useCallback(
    (id: string) => {
      const previousList = latestSnapshotRef.current.reviews;
      const index = previousList.findIndex((item) => item.id === id);
      if (index === -1) return;
      const removed = previousList[index];
      setReviews((items) => items.filter((item) => item.id !== id));
      setNotice(`${removed.period} review deleted.`, () => {
        setReviews((items) => {
          if (items.some((x) => x.id === removed.id)) return items;
          const copy = [...items];
          copy.splice(Math.min(index, copy.length), 0, removed);
          return copy;
        });
      });
    },
    [setNotice],
  );

  const importBackupFile = useCallback(
    async (file: File) => {
      try {
        const result = parseWorkspaceBackup(await file.text());
        if (!result.ok) {
          setNotice(`Import failed: ${result.error}`);
          return;
        }
        setPendingImport(
          result.kind === "legacy-goals"
            ? { kind: "legacy-goals", resolutions: result.resolutions }
            : { kind: "full", data: result.data },
        );
      } catch {
        setNotice("Import failed. Could not read that file.");
      }
    },
    [setNotice],
  );

  const confirmImport = useCallback(() => {
    if (!pendingImport) return;
    if (pendingImport.kind === "legacy-goals") {
      setGoals(pendingImport.resolutions);
      setNotice(`Imported ${pendingImport.resolutions.length} resolutions.`);
    } else {
      const { resolutions, habits: nextHabits, journal: nextJournal, reviews: nextReviews } = pendingImport.data;
      setGoals(resolutions);
      setHabits(nextHabits);
      setJournal(nextJournal);
      setReviews(nextReviews);
      const total = resolutions.length + nextHabits.length + nextJournal.length + nextReviews.length;
      setNotice(`Workspace restored (${total} items).`);
    }
    setPendingImport(null);
  }, [pendingImport, setNotice]);

  const openCommandPalette = useCallback(() => setPaletteOpen(true), []);

  const signOut = useCallback(async () => {
    await supabase?.auth.signOut();
  }, [supabase]);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      user: user as User,
      loaded,
      saveState,
      theme,
      toggleTheme,
      setNotice,
      goals,
      habits,
      journal,
      reviews,
      categoryFilter,
      setCategoryFilter,
      openCreateResolution,
      openEditResolution,
      toggleGoal,
      archiveGoal,
      deleteGoal,
      addMilestone,
      toggleMilestone,
      removeMilestone,
      moveMilestone,
      addHabit,
      renameHabit,
      deleteHabit,
      toggleHabitDate,
      addJournal,
      updateJournal,
      deleteJournal,
      addReview,
      deleteReview,
      exportData,
      importBackupFile,
      openConflictResolver,
      openCommandPalette,
      signOut,
    }),
    [
      user,
      loaded,
      saveState,
      theme,
      toggleTheme,
      setNotice,
      goals,
      habits,
      journal,
      reviews,
      categoryFilter,
      openCreateResolution,
      openEditResolution,
      toggleGoal,
      archiveGoal,
      deleteGoal,
      addMilestone,
      toggleMilestone,
      removeMilestone,
      moveMilestone,
      addHabit,
      renameHabit,
      deleteHabit,
      toggleHabitDate,
      addJournal,
      updateJournal,
      deleteJournal,
      addReview,
      deleteReview,
      exportData,
      importBackupFile,
      openConflictResolver,
      openCommandPalette,
      signOut,
    ],
  );

  if (authLoading) {
    return (
      <div className="grid min-h-screen place-items-center bg-canvas text-sm text-ink-soft">
        Opening your space…
      </div>
    );
  }

  if (!user) return <AuthScreen />;

  if (!loaded) {
    return (
      <div className="grid min-h-screen place-items-center bg-canvas p-6 text-ink">
        <div className="surface w-full max-w-md rounded-2xl p-6 text-center">
          <p className="font-serif text-xl font-medium">
            {loadError ? "Could not load your workspace" : "Opening your journal…"}
          </p>
          <p className="mt-2 text-xs leading-5 text-muted">
            {loadError || "Connecting to your private Project 365 workspace…"}
          </p>
          {loadError && (
            <button
              onClick={() => setRetryCount((n) => n + 1)}
              className="btn-primary mt-5 rounded-xl px-4 py-2.5 text-xs"
            >
              Try again
            </button>
          )}
        </div>
      </div>
    );
  }

  const importDescription = pendingImport
    ? pendingImport.kind === "legacy-goals"
      ? `Import ${pendingImport.resolutions.length} resolutions? Existing habits, journal entries, and reviews will be kept.`
      : `Restore ${pendingImport.data.resolutions.length} resolutions, ${pendingImport.data.habits.length} habits, ${pendingImport.data.journal.length} journal entries, and ${pendingImport.data.reviews.length} reviews? This replaces all current workspace data in your account.`
    : "";

  return (
    <WorkspaceContext.Provider value={value}>
      {children}

      {/* Floating toast with Undo — sits above the mobile bottom bar and never shifts layout. */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="animate-toast-in fixed bottom-20 left-4 right-4 z-[60] flex items-center gap-3 rounded-2xl border border-line-strong bg-raised px-4 py-3 text-xs text-ink shadow-2xl sm:left-auto sm:right-6 sm:max-w-sm lg:bottom-6"
        >
          <span className="min-w-0 flex-1 leading-5">{toast.message}</span>
          {toast.onUndo && (
            <button
              type="button"
              onClick={() => {
                toast.onUndo?.();
                setToast(null);
              }}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[var(--accent-soft)] px-2.5 py-1.5 font-semibold text-gold hover:bg-[var(--accent-line)]"
            >
              <RotateCcw size={12} /> Undo
            </button>
          )}
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss message"
            className="shrink-0 rounded-md p-1 text-muted hover:text-ink"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <ResolutionModal
        open={resolutionModalOpen}
        editingGoal={editingGoal}
        onClose={() => {
          setResolutionModalOpen(false);
          setEditingGoal(null);
        }}
        onSave={saveResolution}
      />
      <ConfirmModal
        open={pendingImport !== null}
        title={pendingImport?.kind === "legacy-goals" ? "Import resolutions?" : "Restore workspace backup?"}
        description={importDescription}
        confirmLabel={pendingImport?.kind === "legacy-goals" ? "Import resolutions" : "Replace & restore"}
        destructive={pendingImport?.kind === "full"}
        onConfirm={confirmImport}
        onCancel={() => setPendingImport(null)}
      />
      <ConflictModal
        open={conflictOpen}
        busy={conflictBusy}
        summary={conflictSummary}
        onExportBackup={exportData}
        onKeepLocal={() => void resolveConflictKeepLocal()}
        onUseCloud={() => void resolveConflictUseCloud()}
        onDismiss={() => setConflictOpen(false)}
      />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </WorkspaceContext.Provider>
  );
}
