"use client";

import { useMemo, useRef, useState } from "react";
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  Filter,
  ListChecks,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { formatDisplayDate } from "@/lib/habits";

const PRIORITY_RANK = { High: 0, Medium: 1, Low: 2 } as const;

export default function ResolutionsView() {
  const {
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
    exportData,
    importBackupFile,
  } = useWorkspace();

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | "Active" | "Completed">("All");
  const [showArchived, setShowArchived] = useState(false);
  const [sortOrder, setSortOrder] = useState<"due" | "priority" | "created">("due");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [milestoneDraft, setMilestoneDraft] = useState("");
  const [milestoneDueDraft, setMilestoneDueDraft] = useState("");
  const importRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return goals
      .filter(
        (goal) =>
          !q ||
          goal.title.toLowerCase().includes(q) ||
          goal.description.toLowerCase().includes(q),
      )
      .filter((goal) => categoryFilter === "All" || goal.category === categoryFilter)
      .filter((goal) => Boolean(goal.archived) === showArchived)
      .filter((goal) => statusFilter === "All" || (statusFilter === "Completed" ? goal.done : !goal.done))
      .sort((a, b) => {
        if (sortOrder === "priority") {
          return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
        }
        if (sortOrder === "created") {
          return b.createdAt.localeCompare(a.createdAt);
        }
        if (a.done !== b.done) return Number(a.done) - Number(b.done);
        if (!a.due && !b.due) return 0;
        if (!a.due) return 1;
        if (!b.due) return -1;
        return a.due.localeCompare(b.due);
      });
  }, [goals, query, categoryFilter, statusFilter, showArchived, sortOrder]);

  const totalItems = goals.length + habits.length + journal.length + reviews.length;

  return (
    <section id="resolutions" className="surface rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-[.14em] text-gold">The plan</p>
          <h2 className="mt-1 font-serif text-2xl font-medium text-ink">Your resolutions</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="field flex items-center gap-2 rounded-xl px-3 py-2">
            <Search size={14} className="text-muted" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search resolutions"
              className="w-36 bg-transparent text-xs text-ink outline-none placeholder:text-muted"
            />
          </div>
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}
            className="field-solid rounded-xl px-3 py-2 text-xs"
          >
            <option value="All">All status</option>
            <option value="Active">Active</option>
            <option value="Completed">Completed</option>
          </select>
          <select
            aria-label="Sort resolutions"
            value={sortOrder}
            onChange={(event) => setSortOrder(event.target.value as typeof sortOrder)}
            className="field-solid rounded-xl px-3 py-2 text-xs"
          >
            <option value="due">Sort: deadline</option>
            <option value="priority">Sort: priority</option>
            <option value="created">Sort: newest</option>
          </select>
          <button
            onClick={() => setShowArchived((value) => !value)}
            className="btn-quiet inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs"
          >
            <Archive size={13} />
            {showArchived ? "Show active" : "Archived"}
          </button>
          <button
            onClick={exportData}
            disabled={totalItems === 0}
            className="btn-quiet inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs disabled:opacity-40"
          >
            <Download size={14} /> Export
          </button>
          <button
            onClick={() => importRef.current?.click()}
            className="btn-quiet inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs"
          >
            <Upload size={14} /> Import
          </button>
          <input
            ref={importRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void importBackupFile(file);
              event.target.value = "";
            }}
          />
          <button
            onClick={openCreateResolution}
            className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs"
          >
            <Plus size={14} /> New
          </button>
        </div>
      </div>

      {categoryFilter !== "All" && (
        <button
          onClick={() => setCategoryFilter("All")}
          className="mt-3 inline-flex items-center gap-2 rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-3 py-1.5 text-xs text-gold"
        >
          <Filter size={12} /> {categoryFilter} <X size={12} />
        </button>
      )}

      <div className="mt-5 divide-y divide-line">
        {filtered.length ? (
          filtered.map((goal) => {
            const milestones = goal.milestones ?? [];
            const doneCount = milestones.filter((step) => step.done).length;
            const allMilestonesDone = !goal.done && milestones.length > 0 && doneCount === milestones.length;
            const pct = goal.done ? 100 : milestones.length ? Math.round((doneCount / milestones.length) * 100) : 0;

            return (
              <div key={goal.id} className="group flex flex-wrap items-start gap-3 py-4">
                <button
                  onClick={() => toggleGoal(goal.id)}
                  aria-label={goal.done ? "Mark as active" : "Mark as completed"}
                  className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border transition ${
                    goal.done
                      ? "border-emerald-500 bg-emerald-500 text-white"
                      : "border-line-strong text-transparent hover:border-gold"
                  }`}
                >
                  <Check size={13} />
                </button>
                <div className="min-w-0 flex-1">
                  <p className={`text-sm font-medium ${goal.done ? "text-muted line-through" : "text-ink"}`}>
                    {goal.title}
                  </p>
                  {goal.description && (
                    <p className="mt-1 max-w-[65ch] text-xs leading-6 text-ink-soft">{goal.description}</p>
                  )}
                  <p className="mt-1.5 text-xs text-muted">
                    {goal.category} · Due {formatDisplayDate(goal.due)}
                    {goal.archived ? " · Archived" : ""}
                  </p>
                  <div className="mt-2.5 flex items-center gap-3">
                    <div className="h-1.5 w-36 overflow-hidden rounded-full bg-[var(--subtle-fill-hover)]">
                      <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-[11px] text-muted">{pct}%</span>
                  </div>

                  {allMilestonesDone && (
                    <button
                      type="button"
                      onClick={() => toggleGoal(goal.id)}
                      className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-3 py-1 text-xs text-gold hover:bg-[var(--accent-line)]"
                    >
                      <Sparkles size={12} /> Every step is done — mark resolution complete?
                    </button>
                  )}
                </div>

                <span className="rounded-md bg-[var(--subtle-fill-hover)] px-2.5 py-1 text-[11px] font-medium text-ink-soft">
                  {goal.priority}
                </span>
                <button
                  onClick={() => setExpandedId(expandedId === goal.id ? null : goal.id)}
                  aria-expanded={expandedId === goal.id}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs text-muted hover:bg-[var(--subtle-fill-hover)] hover:text-ink"
                >
                  <ListChecks size={14} /> {doneCount}/{milestones.length}
                  {expandedId === goal.id ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                </button>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => archiveGoal(goal.id)}
                    aria-label={goal.archived ? `Restore ${goal.title}` : `Archive ${goal.title}`}
                    title={goal.archived ? "Restore" : "Archive"}
                    className="rounded-lg p-2 text-muted hover:bg-[var(--subtle-fill-hover)] hover:text-gold"
                  >
                    <Archive size={14} />
                  </button>
                  <button
                    onClick={() => openEditResolution(goal)}
                    aria-label={`Edit ${goal.title}`}
                    title="Edit"
                    className="rounded-lg p-2 text-muted hover:bg-[var(--subtle-fill-hover)] hover:text-ink"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={() => deleteGoal(goal.id)}
                    aria-label={`Delete ${goal.title}`}
                    title="Delete (can undo)"
                    className="rounded-lg p-2 text-muted hover:bg-rose-500/10 hover:text-rose-400"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                {expandedId === goal.id && (
                  <div className="mt-2 w-full rounded-xl border border-line bg-[var(--subtle-fill)] p-4 sm:ml-9 sm:w-[calc(100%-2.25rem)]">
                    <div className="mb-2 flex items-center justify-between">
                      <p className="text-[11px] font-semibold uppercase tracking-[.14em] text-muted">
                        Smaller steps
                      </p>
                      <span className="text-xs text-muted">
                        {doneCount} of {milestones.length} done
                      </span>
                    </div>

                    {milestones.map((step, index) => (
                      <div key={step.id} className="flex items-center gap-2.5 py-2">
                        <button
                          onClick={() => toggleMilestone(goal.id, step.id)}
                          aria-label={step.done ? "Reopen step" : "Complete step"}
                          className={`grid h-5 w-5 shrink-0 place-items-center rounded border transition ${
                            step.done
                              ? "border-emerald-500 bg-emerald-500 text-white"
                              : "border-line-strong text-transparent hover:border-gold"
                          }`}
                        >
                          <Check size={11} />
                        </button>
                        <span
                          className={`min-w-0 flex-1 text-xs leading-5 ${
                            step.done ? "text-muted line-through" : "text-ink"
                          }`}
                        >
                          {step.title}
                          {step.deadline && (
                            <span className="ml-2 text-[11px] text-gold">
                              Due {formatDisplayDate(step.deadline)}
                            </span>
                          )}
                        </span>
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => moveMilestone(goal.id, step.id, "up")}
                            aria-label={`Move ${step.title} up`}
                            className="rounded p-1 text-muted hover:text-ink disabled:opacity-25"
                          >
                            <ArrowUp size={12} />
                          </button>
                          <button
                            type="button"
                            disabled={index === milestones.length - 1}
                            onClick={() => moveMilestone(goal.id, step.id, "down")}
                            aria-label={`Move ${step.title} down`}
                            className="rounded p-1 text-muted hover:text-ink disabled:opacity-25"
                          >
                            <ArrowDown size={12} />
                          </button>
                          <button
                            onClick={() => removeMilestone(goal.id, step.id)}
                            aria-label={`Remove step ${step.title}`}
                            className="rounded p-1 text-muted hover:text-rose-400"
                          >
                            <X size={13} />
                          </button>
                        </div>
                      </div>
                    ))}

                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        addMilestone(goal.id, milestoneDraft, milestoneDueDraft);
                        setMilestoneDraft("");
                        setMilestoneDueDraft("");
                      }}
                      className="mt-3 flex flex-col gap-2 sm:flex-row"
                    >
                      <input
                        value={milestoneDraft}
                        onChange={(event) => setMilestoneDraft(event.target.value)}
                        maxLength={100}
                        placeholder="Add a smaller next step…"
                        className="field min-w-0 flex-1 rounded-lg px-3 py-2 text-xs"
                      />
                      <div className="flex gap-2">
                        <input
                          aria-label="Milestone deadline"
                          type="date"
                          value={milestoneDueDraft}
                          onChange={(event) => setMilestoneDueDraft(event.target.value)}
                          className="field-solid flex-1 rounded-lg px-2.5 py-2 text-xs sm:w-36"
                        />
                        <button
                          type="submit"
                          aria-label="Add step"
                          className="rounded-lg border border-[var(--accent-line)] bg-[var(--accent-soft)] px-3 py-2 text-xs font-medium text-gold hover:bg-[var(--accent-line)]"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="py-12 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[var(--subtle-fill-hover)] text-gold">
              <Archive size={20} />
            </div>
            <p className="mt-4 font-serif text-xl font-medium text-ink">
              {goals.length ? "Nothing matches those filters" : "Shape your year gently"}
            </p>
            <p className="mx-auto mt-1.5 max-w-sm text-xs leading-6 text-muted">
              {goals.length
                ? "Try clearing your search or checking archived resolutions."
                : "Start with just one meaningful intention—you can always break it into smaller steps later."}
            </p>
            {!goals.length && (
              <button onClick={openCreateResolution} className="btn-primary mt-5 rounded-xl px-4 py-2.5 text-xs">
                Create your first resolution
              </button>
            )}
          </div>
        )}
      </div>

      <p className="mt-4 text-xs text-muted">
        Deletions can be undone right from the confirmation toast. Export a JSON backup anytime.
      </p>
    </section>
  );
}
