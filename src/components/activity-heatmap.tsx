"use client";

import { memo, useMemo } from "react";
import { localDateKey } from "@/lib/habits";

type ActivityDay = { date: string; count: number };

const LEVEL_VARS = [
  "var(--heatmap-0)",
  "var(--heatmap-1)",
  "var(--heatmap-2)",
  "var(--heatmap-3)",
  "var(--heatmap-4)",
] as const;

function ActivityHeatmap({ days }: { days: ActivityDay[] }) {
  const { cells, map, max, total, today } = useMemo(() => {
    const now = new Date();
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const start = new Date(end);
    start.setDate(start.getDate() - 181);
    start.setDate(start.getDate() - start.getDay());

    const dayMap = new Map(days.map((day) => [day.date, day.count]));
    const cellList: Date[] = [];
    for (let cursor = new Date(start); cursor <= end; cursor.setDate(cursor.getDate() + 1)) {
      cellList.push(new Date(cursor));
    }

    const peak = Math.max(1, ...days.map((day) => day.count));
    const sum = days.reduce((acc, day) => acc + day.count, 0);

    return { cells: cellList, map: dayMap, max: peak, total: sum, today: end };
  }, [days]);

  return (
    <section className="surface mt-5 rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-[.14em] text-gold">Showing up adds up</p>
          <h2 className="mt-1 font-serif text-2xl font-medium text-ink">Activity heatmap</h2>
          <p className="mt-1 text-xs text-muted">
            Your habits, journal entries and reflections over the last six months.
          </p>
        </div>
        <p className="text-xs font-medium text-gold">
          {total} recorded {total === 1 ? "action" : "actions"}
        </p>
      </div>

      <div className="mt-5 overflow-x-auto pb-2">
        <div className="min-w-[620px]">
          <div className="mb-2 grid grid-cols-[28px_repeat(26,minmax(0,1fr))] gap-1 text-[11px] text-muted">
            <span />
            {Array.from({ length: 26 }, (_, i) => (
              <span key={i}>
                {i % 4 === 0 ? (cells[i * 7] ?? today).toLocaleDateString(undefined, { month: "short" }) : ""}
              </span>
            ))}
          </div>
          <div className="grid grid-flow-col grid-rows-7 gap-1">
            {cells.map((date) => {
              const key = localDateKey(date);
              const count = map.get(key) ?? 0;
              const level =
                count === 0
                  ? 0
                  : count >= max * 0.75
                    ? 4
                    : count >= max * 0.5
                      ? 3
                      : count >= max * 0.25
                        ? 2
                        : 1;
              return (
                <div
                  key={key}
                  title={`${key}: ${count} ${count === 1 ? "activity" : "activities"}`}
                  className="h-3.5 w-3.5 rounded-[3px]"
                  style={{ background: LEVEL_VARS[level] }}
                />
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-end gap-2 text-[11px] text-muted">
        <span>Less</span>
        {LEVEL_VARS.map((bg) => (
          <span key={bg} className="h-3 w-3 rounded-[3px]" style={{ background: bg }} />
        ))}
        <span>More</span>
      </div>
    </section>
  );
}

export default memo(ActivityHeatmap);
