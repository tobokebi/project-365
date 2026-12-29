"use client";

import { FormEvent, useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { localDateKey, parseLocalDay } from "@/lib/habits";
import { REVIEW_PERIODS } from "@/lib/workspace-types";

const PERIOD_DAYS: Record<string, number> = {
  Weekly: 7,
  Monthly: 30,
  Quarterly: 90,
  Yearly: 365,
};

export default function ReviewsView() {
  const { goals, habits, journal, reviews, addReview, deleteReview } = useWorkspace();
  const [period, setPeriod] = useState<string>("Weekly");
  const [wins, setWins] = useState("");
  const [lessons, setLessons] = useState("");
  const [nextSteps, setNextSteps] = useState("");
  const [rating, setRating] = useState(3);

  // Give the user a calm factual recap of the period so reflection doesn't start from memory alone.
  const recap = useMemo(() => {
    const days = PERIOD_DAYS[period] ?? 7;
    const today = parseLocalDay(localDateKey()) ?? new Date();
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (days - 1));
    const startMs = start.getTime();
    const endMs = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59, 999).getTime();

    let habitCheckIns = 0;
    for (const habit of habits) {
      for (const dateStr of habit.logs) {
        const d = parseLocalDay(dateStr);
        if (d && d.getTime() >= startMs && d.getTime() <= endMs) habitCheckIns += 1;
      }
    }

    const journalCount = journal.filter((entry) => {
      const d = parseLocalDay(entry.date);
      return d && d.getTime() >= startMs && d.getTime() <= endMs;
    }).length;

    const goalsCompleted = goals.filter((goal) => {
      if (!goal.done || !goal.completedAt) return false;
      const d = parseLocalDay(goal.completedAt);
      return d && d.getTime() >= startMs && d.getTime() <= endMs;
    }).length;

    return { days, habitCheckIns, journalCount, goalsCompleted };
  }, [period, goals, habits, journal]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    addReview(period, wins, lessons, nextSteps, rating);
    setWins("");
    setLessons("");
    setNextSteps("");
  }

  return (
    <section id="reviews" className="surface rounded-2xl p-5 sm:p-6">
      <p className="text-xs font-medium uppercase tracking-[.14em] text-gold">Pause · Reflect · Adjust</p>
      <h2 className="mt-1 font-serif text-2xl font-medium text-ink">Periodic reviews</h2>

      <div className="surface-soft mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl px-4 py-3 text-xs text-ink-soft">
        <span className="font-medium text-gold">Last {recap.days} days:</span>
        <span>
          <strong className="text-ink">{recap.habitCheckIns}</strong> habit{" "}
          {recap.habitCheckIns === 1 ? "check-in" : "check-ins"}
        </span>
        <span>
          <strong className="text-ink">{recap.journalCount}</strong> journal{" "}
          {recap.journalCount === 1 ? "entry" : "entries"}
        </span>
        <span>
          <strong className="text-ink">{recap.goalsCompleted}</strong>{" "}
          {recap.goalsCompleted === 1 ? "resolution" : "resolutions"} completed
        </span>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3">
        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Review period"
            value={period}
            onChange={(event) => setPeriod(event.target.value)}
            className="field-solid rounded-xl px-3.5 py-2.5 text-xs"
          >
            {REVIEW_PERIODS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <select
            aria-label="Review rating"
            value={rating}
            onChange={(event) => setRating(Number(event.target.value))}
            className="field-solid rounded-xl px-3.5 py-2.5 text-xs"
          >
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {period} rating: {n}/5
              </option>
            ))}
          </select>
        </div>
        <textarea
          value={wins}
          onChange={(event) => setWins(event.target.value)}
          rows={2}
          placeholder="What went well?"
          className="field w-full rounded-xl px-4 py-3 text-sm leading-6"
        />
        <textarea
          value={lessons}
          onChange={(event) => setLessons(event.target.value)}
          rows={2}
          placeholder="What did you learn or notice?"
          className="field w-full rounded-xl px-4 py-3 text-sm leading-6"
        />
        <textarea
          value={nextSteps}
          onChange={(event) => setNextSteps(event.target.value)}
          rows={2}
          placeholder="What small adjustment will help next?"
          className="field w-full rounded-xl px-4 py-3 text-sm leading-6"
        />
        <button className="btn-primary rounded-xl px-5 py-2.5 text-xs">Save review</button>
      </form>

      <div className="mt-7 space-y-3 border-t border-line pt-6">
        {reviews.map((review) => (
          <article key={review.id} className="surface-soft rounded-xl p-5">
            <div className="flex justify-between gap-3">
              <div>
                <p className="font-serif text-lg font-medium text-ink">
                  {review.period} reflection · {review.rating}/5
                </p>
                <p className="mt-1 text-xs text-muted">{new Date(review.date).toLocaleDateString()}</p>
              </div>
              <button
                onClick={() => deleteReview(review.id)}
                aria-label="Delete review"
                title="Delete (can undo)"
                className="rounded-lg p-2 text-muted hover:bg-rose-500/10 hover:text-rose-400"
              >
                <Trash2 size={14} />
              </button>
            </div>
            <div className="mt-3 max-w-[65ch] space-y-2.5 text-sm leading-6 text-ink-soft">
              {review.wins && (
                <p>
                  <span className="font-medium text-gold">Wins:</span> {review.wins}
                </p>
              )}
              {review.lessons && (
                <p>
                  <span className="font-medium text-gold">Lessons:</span> {review.lessons}
                </p>
              )}
              {review.nextSteps && (
                <p>
                  <span className="font-medium text-gold">Next:</span> {review.nextSteps}
                </p>
              )}
            </div>
          </article>
        ))}

        {!reviews.length && (
          <div className="py-10 text-center">
            <p className="font-serif text-xl font-medium text-ink">Use reviews to adjust, never judge</p>
            <p className="mx-auto mt-1.5 max-w-sm text-xs leading-6 text-muted">
              A 5-minute check-in each week helps you refine milestones instead of treating missed days as failure.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
