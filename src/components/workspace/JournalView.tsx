"use client";

import { FormEvent, useMemo, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { localDateKey, parseLocalDay, toLocalDateKey } from "@/lib/habits";
import { JOURNAL_MOODS, type JournalEntry } from "@/lib/workspace-types";

const PROMPTS = [
  "What gave you energy today?",
  "A small win worth remembering:",
  "One thing I can let go of:",
];

function groupHeadingForDate(dateValue: string, todayKey: string): string {
  const key = toLocalDateKey(dateValue);
  if (!key) return "Earlier";
  if (key === todayKey) return "Today";

  const today = parseLocalDay(todayKey);
  const entryDay = parseLocalDay(key);
  if (!today || !entryDay) return "Earlier";

  const diffDays = Math.round((today.getTime() - entryDay.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 1) return "Yesterday";
  if (diffDays > 1 && diffDays < 7) return "Earlier this week";
  return entryDay.toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

export default function JournalView() {
  const { journal, addJournal, updateJournal, deleteJournal } = useWorkspace();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [mood, setMood] = useState<string>("Good");
  const [query, setQuery] = useState("");
  const [dateFilter, setDateFilter] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editMood, setEditMood] = useState<string>("Good");

  const todayKey = localDateKey();

  const groupedEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    const visible = journal.filter((entry) => {
      const matchesText =
        !q || entry.title.toLowerCase().includes(q) || entry.content.toLowerCase().includes(q);
      const matchesDate = !dateFilter || toLocalDateKey(entry.date) === dateFilter;
      return matchesText && matchesDate;
    });

    const groups: { heading: string; entries: JournalEntry[] }[] = [];
    for (const entry of visible) {
      const heading = groupHeadingForDate(entry.date, todayKey);
      const last = groups[groups.length - 1];
      if (last && last.heading === heading) last.entries.push(entry);
      else groups.push({ heading, entries: [entry] });
    }
    return groups;
  }, [journal, query, dateFilter, todayKey]);

  const hasVisibleEntries = groupedEntries.length > 0;

  function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!content.trim()) return;
    addJournal(title, content, mood);
    setTitle("");
    setContent("");
  }

  function applyPrompt(prompt: string) {
    setContent((current) => (current.trim() ? `${current.trimEnd()}\n\n${prompt} ` : `${prompt} `));
  }

  function startEdit(entry: JournalEntry) {
    setEditingId(entry.id);
    setEditTitle(entry.title);
    setEditContent(entry.content);
    setEditMood(entry.mood);
  }

  function handleSaveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingId || !editContent.trim()) return;
    updateJournal(editingId, editTitle, editContent, editMood);
    setEditingId(null);
  }

  return (
    <section id="journal" className="surface rounded-2xl p-5 sm:p-6">
      <p className="text-xs font-medium uppercase tracking-[.14em] text-gold">Private notes</p>
      <h2 className="mt-1 font-serif text-2xl font-medium text-ink">Journal</h2>

      <form onSubmit={handleAdd} className="mt-5 space-y-3">
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={120}
          placeholder="Entry title (optional)"
          className="field w-full rounded-xl px-4 py-3 text-sm"
        />

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] text-muted">Prompts:</span>
          {PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => applyPrompt(prompt)}
              className="rounded-full border border-line bg-[var(--subtle-fill)] px-3 py-1 text-[11px] text-ink-soft hover:border-[var(--accent-line)] hover:text-gold"
            >
              {prompt}
            </button>
          ))}
        </div>

        <textarea
          required
          rows={5}
          maxLength={10000}
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder="What's on your mind today?"
          className="field w-full rounded-xl px-4 py-3.5 text-sm leading-7"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <select
            aria-label="Mood"
            value={mood}
            onChange={(event) => setMood(event.target.value)}
            className="field-solid rounded-xl px-3.5 py-2.5 text-xs"
          >
            {JOURNAL_MOODS.map((m) => (
              <option key={m} value={m}>
                Mood: {m}
              </option>
            ))}
          </select>
          <button className="btn-primary rounded-xl px-5 py-2.5 text-xs">Save entry</button>
        </div>
      </form>

      <div className="mt-7 grid gap-2 border-t border-line pt-6 sm:grid-cols-[1fr_auto]">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search journal entries"
          className="field rounded-xl px-3.5 py-2.5 text-xs"
        />
        <input
          aria-label="Filter journal by date"
          type="date"
          value={dateFilter}
          onChange={(event) => setDateFilter(event.target.value)}
          className="field-solid rounded-xl px-3.5 py-2.5 text-xs"
        />
      </div>

      <div className="mt-6 space-y-7">
        {groupedEntries.map((group) => (
          <div key={group.heading}>
            <h3 className="mb-3 font-serif text-lg font-medium text-ink">{group.heading}</h3>
            <div className="space-y-3">
              {group.entries.map((entry) =>
                editingId === entry.id ? (
                  <form
                    key={entry.id}
                    onSubmit={handleSaveEdit}
                    className="space-y-3 rounded-xl border border-[var(--accent-line)] bg-[var(--subtle-fill)] p-4"
                  >
                    <input
                      autoFocus
                      maxLength={120}
                      value={editTitle}
                      onChange={(event) => setEditTitle(event.target.value)}
                      aria-label="Edit entry title"
                      className="field w-full rounded-lg px-3 py-2 text-sm"
                    />
                    <textarea
                      required
                      rows={5}
                      maxLength={10000}
                      value={editContent}
                      onChange={(event) => setEditContent(event.target.value)}
                      aria-label="Edit entry content"
                      className="field w-full rounded-lg px-3 py-2.5 text-sm leading-7"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <select
                        aria-label="Edit entry mood"
                        value={editMood}
                        onChange={(event) => setEditMood(event.target.value)}
                        className="field-solid rounded-lg px-3 py-2 text-xs"
                      >
                        {JOURNAL_MOODS.map((m) => (
                          <option key={m} value={m}>
                            Mood: {m}
                          </option>
                        ))}
                      </select>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="btn-quiet rounded-lg px-3 py-2 text-xs"
                        >
                          Cancel
                        </button>
                        <button type="submit" className="btn-primary rounded-lg px-4 py-2 text-xs">
                          Save changes
                        </button>
                      </div>
                    </div>
                  </form>
                ) : (
                  <article key={entry.id} className="surface-soft rounded-xl p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-serif text-lg font-medium text-ink">{entry.title}</p>
                        <p className="mt-1 text-xs text-muted">
                          {new Date(entry.date).toLocaleString(undefined, {
                            month: "short",
                            day: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                          })}{" "}
                          · {entry.mood}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => startEdit(entry)}
                          aria-label="Edit journal entry"
                          className="rounded-lg p-2 text-muted hover:bg-[var(--subtle-fill-hover)] hover:text-gold"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => deleteJournal(entry.id)}
                          aria-label="Delete journal entry"
                          title="Delete (can undo)"
                          className="rounded-lg p-2 text-muted hover:bg-rose-500/10 hover:text-rose-400"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <p className="mt-3 max-w-[65ch] whitespace-pre-wrap text-sm leading-7 text-ink-soft">
                      {entry.content}
                    </p>
                  </article>
                ),
              )}
            </div>
          </div>
        ))}
      </div>

      {!hasVisibleEntries && (
        <div className="py-10 text-center">
          <p className="font-serif text-xl font-medium text-ink">
            {journal.length ? "No entries match those filters" : "A quiet page waiting for you"}
          </p>
          <p className="mx-auto mt-1.5 max-w-sm text-xs leading-6 text-muted">
            {journal.length
              ? "Try a different keyword or date."
              : "Even two honest sentences help you notice what shaped your week."}
          </p>
        </div>
      )}
    </section>
  );
}
