"use client";

import { CloudDownload, Download, HardDrive, ShieldAlert, X } from "lucide-react";

export type ConflictSummary = {
  localUpdatedAt: string | null;
  cloudUpdatedAt: string | null;
  localCounts: { resolutions: number; habits: number; journal: number; reviews: number };
  cloudCounts: { resolutions: number; habits: number; journal: number; reviews: number } | null;
};

type ConflictModalProps = {
  open: boolean;
  busy: boolean;
  summary: ConflictSummary | null;
  onExportBackup: () => void;
  onKeepLocal: () => void;
  onUseCloud: () => void;
  onDismiss: () => void;
};

function formatTime(value: string | null): string {
  if (!value) return "Not yet synced";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown time" : date.toLocaleString();
}

export default function ConflictModal({
  open,
  busy,
  summary,
  onExportBackup,
  onKeepLocal,
  onUseCloud,
  onDismiss,
}: ConflictModalProps) {
  if (!open || !summary) return null;

  return (
    <div
      className="animate-fade-in fixed inset-0 z-[75] grid place-items-center overflow-y-auto bg-black/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="conflict-modal-title"
    >
      <div className="surface animate-modal-pop my-8 w-full max-w-lg rounded-2xl p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-500/15 text-gold">
              <ShieldAlert size={18} />
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[.16em] text-gold">Sync conflict</p>
              <h2 id="conflict-modal-title" className="font-serif text-xl font-medium text-ink">
                Your workspace changed elsewhere
              </h2>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onDismiss}
            aria-label="Resolve later"
            className="rounded-lg p-1.5 text-muted hover:text-ink disabled:opacity-50"
          >
            <X size={16} />
          </button>
        </div>

        <p className="mt-3 text-xs leading-6 text-ink-soft">
          Another device saved newer changes while this device had unsynced edits. Your offline copy is safe and nothing has been overwritten. Export a backup first if you want to compare both.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="surface-soft rounded-xl p-3.5">
            <div className="flex items-center gap-2 text-xs font-medium text-gold">
              <HardDrive size={14} /> This device
            </div>
            <p className="mt-1 text-[11px] text-muted">{formatTime(summary.localUpdatedAt)}</p>
            <ul className="mt-2.5 space-y-1 text-xs text-ink-soft">
              <li>{summary.localCounts.resolutions} resolutions</li>
              <li>{summary.localCounts.habits} habits</li>
              <li>{summary.localCounts.journal} journal entries</li>
              <li>{summary.localCounts.reviews} reviews</li>
            </ul>
          </div>

          <div className="surface-soft rounded-xl p-3.5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#5e8aa6]">
              <CloudDownload size={14} /> Cloud version
            </div>
            <p className="mt-1 text-[11px] text-muted">{formatTime(summary.cloudUpdatedAt)}</p>
            {summary.cloudCounts ? (
              <ul className="mt-2.5 space-y-1 text-xs text-ink-soft">
                <li>{summary.cloudCounts.resolutions} resolutions</li>
                <li>{summary.cloudCounts.habits} habits</li>
                <li>{summary.cloudCounts.journal} journal entries</li>
                <li>{summary.cloudCounts.reviews} reviews</li>
              </ul>
            ) : (
              <p className="mt-2.5 text-xs text-muted">Cloud counts unavailable offline.</p>
            )}
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-between">
          <button
            type="button"
            disabled={busy}
            onClick={onExportBackup}
            className="btn-quiet inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs disabled:opacity-50"
          >
            <Download size={14} /> Export local backup
          </button>
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={onUseCloud}
              className="btn-quiet rounded-xl px-4 py-2.5 text-xs font-medium disabled:opacity-50"
            >
              {busy ? "Working…" : "Use cloud version"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={onKeepLocal}
              className="btn-primary rounded-xl px-4 py-2.5 text-xs disabled:opacity-50"
            >
              {busy ? "Working…" : "Keep this device"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
