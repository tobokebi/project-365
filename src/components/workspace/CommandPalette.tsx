"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  BookOpen,
  CalendarDays,
  Check,
  ClipboardCheck,
  Download,
  LayoutDashboard,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  Target,
  TrendingUp,
} from "lucide-react";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { isHabitScheduledOn, localDateKey } from "@/lib/habits";

type ActionItem = {
  id: string;
  label: string;
  hint: string;
  group: "Quick actions" | "Today's habits" | "Go to";
  icon: typeof Target;
  onSelect: () => void;
};

type CommandPaletteProps = {
  open: boolean;
  onClose: () => void;
};

export default function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const {
    theme,
    toggleTheme,
    habits,
    toggleHabitDate,
    openCreateResolution,
    exportData,
  } = useWorkspace();

  useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  const items = useMemo<ActionItem[]>(() => {
    const today = localDateKey();
    const go = (href: string) => () => {
      router.push(href);
      onClose();
    };

    const actions: ActionItem[] = [
      {
        id: "new-res",
        label: "New resolution",
        hint: "Add an intention for your year",
        group: "Quick actions",
        icon: Plus,
        onSelect: () => {
          onClose();
          openCreateResolution();
        },
      },
      {
        id: "write-journal",
        label: "Write a journal entry",
        hint: "Open your private notes",
        group: "Quick actions",
        icon: BookOpen,
        onSelect: go("/journal"),
      },
      {
        id: "toggle-theme",
        label: theme === "dark" ? "Switch to Paper light mode" : "Switch to Dark mode",
        hint: "Toggle notebook appearance",
        group: "Quick actions",
        icon: theme === "dark" ? Sun : Moon,
        onSelect: () => {
          toggleTheme();
          onClose();
        },
      },
      {
        id: "export-backup",
        label: "Export JSON backup",
        hint: "Download your full workspace",
        group: "Quick actions",
        icon: Download,
        onSelect: () => {
          exportData();
          onClose();
        },
      },
    ];

    const habitActions: ActionItem[] = habits
      .filter((habit) => isHabitScheduledOn(habit))
      .map((habit) => {
        const done = habit.logs.includes(today);
        return {
          id: `habit-${habit.id}`,
          label: habit.name,
          hint: done ? "Checked in today · tap to undo" : "Tap to check in for today",
          group: "Today's habits" as const,
          icon: done ? Check : Activity,
          onSelect: () => {
            toggleHabitDate(habit.id, today);
            onClose();
          },
        };
      });

    const nav: ActionItem[] = [
      { id: "nav-today", label: "Today", hint: "Daily overview", group: "Go to", icon: LayoutDashboard, onSelect: go("/dashboard") },
      { id: "nav-goals", label: "Resolutions", hint: "Annual goals & steps", group: "Go to", icon: Target, onSelect: go("/resolutions") },
      { id: "nav-habits", label: "Habits", hint: "Schedules & check-ins", group: "Go to", icon: Activity, onSelect: go("/habits") },
      { id: "nav-journal", label: "Journal", hint: "Private reflections", group: "Go to", icon: BookOpen, onSelect: go("/journal") },
      { id: "nav-calendar", label: "Calendar", hint: "Timeline & deadlines", group: "Go to", icon: CalendarDays, onSelect: go("/calendar") },
      { id: "nav-analytics", label: "Analytics", hint: "Trends & consistency", group: "Go to", icon: TrendingUp, onSelect: go("/analytics") },
      { id: "nav-reviews", label: "Reviews", hint: "Periodic recaps", group: "Go to", icon: ClipboardCheck, onSelect: go("/reviews") },
      { id: "nav-settings", label: "Profile & settings", hint: "Account, backups & security", group: "Go to", icon: Settings, onSelect: go("/profile") },
    ];

    return [...actions, ...habitActions, ...nav];
  }, [theme, toggleTheme, habits, toggleHabitDate, openCreateResolution, exportData, router, onClose]);

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = !q
      ? items
      : items.filter(
          (item) =>
            item.label.toLowerCase().includes(q) || item.hint.toLowerCase().includes(q),
        );
    const groups: { name: ActionItem["group"]; items: ActionItem[] }[] = [];
    for (const item of filtered) {
      const existing = groups.find((g) => g.name === item.group);
      if (existing) existing.items.push(item);
      else groups.push({ name: item.group, items: [item] });
    }
    return groups;
  }, [items, query]);

  if (!open) return null;

  return (
    <div
      className="animate-fade-in fixed inset-0 z-[80] flex items-start justify-center bg-black/60 px-4 pt-[12vh] backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Quick actions"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="surface animate-modal-pop w-full max-w-lg overflow-hidden rounded-2xl shadow-2xl">
        <div className="flex items-center gap-3 border-b border-line px-4 py-3.5">
          <Search size={16} className="shrink-0 text-muted" />
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search actions, habits, or pages…"
            className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
          />
          <kbd className="rounded border border-line bg-[var(--subtle-fill)] px-1.5 py-0.5 text-[10px] text-muted">
            ESC
          </kbd>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {grouped.length ? (
            grouped.map((group) => (
              <div key={group.name} className="mb-2 last:mb-0">
                <p className="px-3 py-1.5 text-[11px] font-medium uppercase tracking-[.12em] text-muted">
                  {group.name}
                </p>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={item.onSelect}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-[var(--subtle-fill-hover)]"
                      >
                        <Icon size={16} className="shrink-0 text-gold" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-ink">{item.label}</span>
                          <span className="block truncate text-xs text-muted">{item.hint}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          ) : (
            <p className="py-10 text-center text-xs text-muted">No matching actions.</p>
          )}
        </div>
      </div>
    </div>
  );
}
