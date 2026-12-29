"use client";

import { useMemo } from "react";
import ActivityHeatmap from "@/components/activity-heatmap";
import DeeperAnalytics from "@/components/deeper-analytics";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { toLocalDateKey } from "@/lib/habits";

export default function AnalyticsView() {
  const { goals, habits, journal, reviews } = useWorkspace();

  const activityDays = useMemo(() => {
    const counts = new Map<string, number>();
    const add = (date: string) => {
      const key = toLocalDateKey(date);
      if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
    };
    goals.forEach((goal) => {
      if (goal.done && goal.completedAt) add(goal.completedAt);
    });
    habits.forEach((habit) => habit.logs.forEach(add));
    journal.forEach((entry) => add(entry.date));
    reviews.forEach((review) => add(review.date));
    return Array.from(counts, ([date, count]) => ({ date, count }));
  }, [goals, habits, journal, reviews]);

  return (
    <>
      <ActivityHeatmap days={activityDays} />
      <DeeperAnalytics goals={goals} habits={habits} journal={journal} reviews={reviews} />
    </>
  );
}
