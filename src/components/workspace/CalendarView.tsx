"use client";

import { useMemo } from "react";
import CalendarTimeline, { type CalendarEvent } from "@/components/calendar-timeline";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { isValidDateKey, toLocalDateKey } from "@/lib/habits";

export default function CalendarView() {
  const { goals, habits, journal, reviews } = useWorkspace();

  const calendarEvents = useMemo<CalendarEvent[]>(() => {
    const events: CalendarEvent[] = [];
    goals.forEach((goal) => {
      if (isValidDateKey(goal.due)) {
        events.push({
          id: `goal-due-${goal.id}`,
          date: goal.due,
          title: goal.title,
          kind: "Resolution",
          detail: `${goal.done ? "Completed resolution" : "Resolution deadline"} · ${goal.category}`,
        });
      }
      if (goal.done && goal.completedAt) {
        const doneKey = toLocalDateKey(goal.completedAt);
        if (doneKey) {
          events.push({
            id: `goal-done-${goal.id}`,
            date: doneKey,
            title: goal.title,
            kind: "Resolution",
            detail: "Resolution completed",
          });
        }
      }
    });
    habits.forEach((habit) =>
      habit.logs.forEach((date) => {
        if (isValidDateKey(date)) {
          events.push({
            id: `habit-${habit.id}-${date}`,
            date,
            title: habit.name,
            kind: "Habit",
            detail: "Habit check-in",
          });
        }
      }),
    );
    journal.forEach((entry) => {
      const key = toLocalDateKey(entry.date);
      if (key) {
        events.push({
          id: `journal-${entry.id}`,
          date: key,
          title: entry.title,
          kind: "Journal",
          detail: entry.mood ? `Mood: ${entry.mood}` : undefined,
        });
      }
    });
    reviews.forEach((review) => {
      const key = toLocalDateKey(review.date);
      if (key) {
        events.push({
          id: `review-${review.id}`,
          date: key,
          title: `${review.period} reflection`,
          kind: "Review",
          detail: `Rating: ${review.rating}/5`,
        });
      }
    });
    return events;
  }, [goals, habits, journal, reviews]);

  return <CalendarTimeline events={calendarEvents} />;
}
