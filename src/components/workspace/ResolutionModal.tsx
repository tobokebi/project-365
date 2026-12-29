"use client";

import { FormEvent, useEffect, useState } from "react";
import { X } from "lucide-react";
import type { Category, Goal, Priority } from "@/lib/workspace-types";
import { CATEGORY_ITEMS } from "@/components/workspace/category-meta";
import { localDateKey } from "@/lib/habits";

type ResolutionModalProps = {
  open: boolean;
  editingGoal: Goal | null;
  onClose: () => void;
  onSave: (values: {
    title: string;
    description: string;
    category: Category;
    due: string;
    priority: Priority;
  }) => void;
};

export default function ResolutionModal({
  open,
  editingGoal,
  onClose,
  onSave,
}: ResolutionModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<Category>("Personal");
  const [due, setDue] = useState("");
  const [priority, setPriority] = useState<Priority>("Medium");

  useEffect(() => {
    if (!open) return;
    if (editingGoal) {
      setTitle(editingGoal.title);
      setDescription(editingGoal.description);
      setCategory(editingGoal.category);
      setDue(editingGoal.due);
      setPriority(editingGoal.priority);
    } else {
      const currentYear = new Date().getFullYear();
      const defaultDue = `${Math.max(currentYear, 2027)}-12-31`;
      setTitle("");
      setDescription("");
      setCategory("Personal");
      setDue(defaultDue > localDateKey() ? defaultDue : "");
      setPriority("Medium");
    }
  }, [open, editingGoal]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    onSave({
      title: cleanTitle,
      description: description.trim(),
      category,
      due,
      priority,
    });
    onClose();
  }

  return (
    <div
      className="animate-fade-in fixed inset-0 z-[65] grid place-items-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="resolution-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form onSubmit={handleSubmit} className="surface animate-modal-pop my-8 w-full max-w-lg rounded-2xl p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[.18em] text-gold">
              {editingGoal ? "Refine your commitment" : "Make a commitment"}
            </p>
            <h2 id="resolution-modal-title" className="mt-1 font-serif text-2xl font-medium text-ink">
              {editingGoal ? "Edit resolution" : "New resolution"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-muted hover:text-ink"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <label className="mt-6 block text-xs text-muted">
          What do you want to achieve?
          <input
            autoFocus
            required
            maxLength={120}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. Read one book every month"
            className="field mt-2 w-full rounded-xl px-4 py-3 text-sm"
          />
        </label>

        <label className="mt-4 block text-xs text-muted">
          Why does this matter? <span className="opacity-70">(optional)</span>
          <textarea
            maxLength={500}
            rows={3}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Add a little context or describe what success looks like…"
            className="field mt-2 w-full resize-y rounded-xl px-4 py-3 text-sm leading-6"
          />
        </label>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="text-xs text-muted">
            Life area
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value as Category)}
              className="field-solid mt-2 w-full rounded-xl px-3 py-3 text-sm"
            >
              {CATEGORY_ITEMS.map((item) => (
                <option key={item.name} value={item.name}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-muted">
            Target date <span className="opacity-70">(optional)</span>
            <input
              type="date"
              value={due}
              onChange={(event) => setDue(event.target.value)}
              className="field-solid mt-2 w-full rounded-xl px-3 py-3 text-sm"
            />
          </label>
          <label className="text-xs text-muted sm:col-span-2">
            Priority
            <select
              value={priority}
              onChange={(event) => setPriority(event.target.value as Priority)}
              className="field-solid mt-2 w-full rounded-xl px-3 py-3 text-sm"
            >
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </label>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="btn-quiet rounded-xl px-4 py-2.5 text-sm"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn-primary rounded-xl px-5 py-2.5 text-sm"
          >
            {editingGoal ? "Save changes" : "Add resolution"}
          </button>
        </div>
      </form>
    </div>
  );
}
