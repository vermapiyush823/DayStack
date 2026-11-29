"use client";

import { useSyncExternalStore } from "react";
import {
  BookOpen,
  Briefcase,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  Dumbbell,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useWeeklyReview } from "@/hooks/useWeeklyReview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const emptySubscribe = () => () => {};

export default function WeeklyReviewPage() {
  const { data, isLoading } = useWeeklyReview();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const deepWorkHours = data
    ? (data.work.totalFocusedMinutes / 60).toFixed(1)
    : "0.0";

  const handleCopyBragDoc = async () => {
    if (!data) return;

    const deltaLabel =
      data.fitness.weightDeltaKg !== null
        ? `${data.fitness.weightDeltaKg > 0 ? "+" : ""}${data.fitness.weightDeltaKg} kg`
        : "N/A";

    const lines: string[] = [
      `# DayStack Weekly Recap (${data.range.startDate} → ${data.range.endDate})`,
      "",
      "## Summary Metrics",
      `- **Tasks Shipped:** ${data.work.completedCount}`,
      `- **Deep Work:** ${deepWorkHours}h (${data.work.totalFocusedMinutes}m)`,
      `- **Study Reviews Completed:** ${data.study.totalReviews}`,
      `- **Workouts Logged:** ${data.fitness.workoutsLogged} (Weight Δ: ${deltaLabel}, Habit Rate: ${data.fitness.habitCompletionRate}%)`,
      "",
      "## Shipped Work (Brag Doc)",
      ...(data.work.completedTasks.length > 0
        ? data.work.completedTasks.map((t) => {
            const mins =
              t.focusedMinutes > 0 ? ` _(${t.focusedMinutes}m focused)_` : "";
            return `- ${t.title}${mins}`;
          })
        : ["- _No completed tasks in the last 7 days_"]),
      "",
      "## Study Breakdown",
      ...(data.study.reviewsByCategory.length > 0
        ? data.study.reviewsByCategory.map(
            (c) => `- **${c.category}:** ${c.count} reviews`
          )
        : ["- _No study reviews logged_"]),
    ];

    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      toast.success("Weekly Brag Doc copied as Markdown");
    } catch {
      toast.error("Could not access clipboard");
    }
  };

  if (isLoading || !data) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-64 animate-pulse rounded-lg bg-[#18181B]" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl border border-[#27272A] bg-[#18181B]"
            />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-xl border border-[#27272A] bg-[#18181B]" />
      </div>
    );
  }

  const weightDelta = data.fitness.weightDeltaKg;
  const weightDeltaText =
    weightDelta === null
      ? "—"
      : `${weightDelta > 0 ? "+" : ""}${weightDelta} kg (7d)`;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-zinc-50 sm:text-2xl">
              Weekly Auto-Recap
            </h1>
            <Badge
              variant="outline"
              className="border-[#27272A] bg-[#18181B] font-mono text-xs text-zinc-400"
            >
              {data.range.startDate} → {data.range.endDate}
            </Badge>
          </div>
          <p className="text-sm text-zinc-400">
            7-day execution summary across Work, Study, and Fitness.
          </p>
        </div>

        <Button
          type="button"
          onClick={handleCopyBragDoc}
          className="min-h-[44px] lg:min-h-0 gap-2 bg-zinc-50 text-zinc-950 hover:bg-zinc-200"
        >
          <ClipboardCopy className="h-4 w-4" />
          Copy Markdown
        </Button>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border border-[#27272A] bg-[#18181B] ring-0">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs text-zinc-400">
              <span>Tasks Shipped</span>
              <Briefcase className="h-4 w-4 text-[var(--pillar-work)]" />
            </CardDescription>
            <CardTitle className="font-mono text-2xl font-semibold text-zinc-50">
              {data.work.completedCount}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-zinc-500">
              Completed across last 7 days
            </p>
          </CardContent>
        </Card>

        <Card className="border border-[#27272A] bg-[#18181B] ring-0">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs text-zinc-400">
              <span>Deep Work Hours</span>
              <Clock className="h-4 w-4 text-[var(--pillar-work)]" />
            </CardDescription>
            <CardTitle className="font-mono text-2xl font-semibold text-zinc-50">
              {deepWorkHours}h
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-xs text-zinc-500">
              {data.work.totalFocusedMinutes} focused minutes
            </p>
          </CardContent>
        </Card>

        <Card className="border border-[#27272A] bg-[#18181B] ring-0">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs text-zinc-400">
              <span>Study Reviews</span>
              <BookOpen className="h-4 w-4 text-[var(--pillar-study)]" />
            </CardDescription>
            <CardTitle className="font-mono text-2xl font-semibold text-zinc-50">
              {data.study.totalReviews}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-zinc-500">
              Across {data.study.reviewsByCategory.length} active categor
              {data.study.reviewsByCategory.length === 1 ? "y" : "ies"}
            </p>
          </CardContent>
        </Card>

        <Card className="border border-[#27272A] bg-[#18181B] ring-0">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs text-zinc-400">
              <span>Workouts Logged</span>
              <Dumbbell className="h-4 w-4 text-[var(--pillar-fitness)]" />
            </CardDescription>
            <CardTitle className="font-mono text-2xl font-semibold text-zinc-50">
              {data.fitness.workoutsLogged} / 7
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-xs text-zinc-400">
              Weight Δ: {weightDeltaText}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Exportable Brag Doc + Study Category BarChart */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Exportable Brag Doc */}
        <Card className="border border-[#27272A] bg-[#18181B] ring-0">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-zinc-100">
                <CheckCircle2 className="h-4 w-4 text-indigo-400" />
                Exportable Brag Doc
              </CardTitle>
              <CardDescription className="text-xs text-zinc-400">
                Completed Work tasks from the past 7 days
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={handleCopyBragDoc}
              className="gap-1.5 border-[#27272A] bg-[#09090B] text-xs text-zinc-200 hover:bg-zinc-800"
            >
              <ClipboardCopy className="h-3 w-3" />
              Copy Markdown
            </Button>
          </CardHeader>
          <CardContent>
            {data.work.completedTasks.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#27272A] bg-[#09090B]/60 py-10 text-center text-xs text-zinc-500">
                Ship Work tasks to populate your weekly Brag Doc automatically.
              </div>
            ) : (
              <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {data.work.completedTasks.map((task) => (
                  <li
                    key={task._id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[#27272A] bg-[#09090B]/70 px-3 py-2 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <span className="truncate text-zinc-100">
                        {task.title}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 font-mono text-[11px] text-zinc-500">
                      {task.focusedMinutes > 0 && (
                        <span className="text-indigo-300">
                          {task.focusedMinutes}m
                        </span>
                      )}
                      {task.scheduledDate && <span>{task.scheduledDate}</span>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Study Reviews by Category Bar Chart */}
        <Card className="border border-[#27272A] bg-[#18181B] ring-0">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-zinc-100">
              <TrendingUp className="h-4 w-4 text-[var(--pillar-study)]" />
              Study Reviews by Category
            </CardTitle>
            <CardDescription className="text-xs text-zinc-400">
              Spaced-repetition effort distribution over the last 7 days
            </CardDescription>
          </CardHeader>
          <CardContent>
            {mounted && data.study.reviewsByCategory.length > 0 ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.study.reviewsByCategory}
                    margin={{ top: 8, right: 8, left: -20, bottom: 8 }}
                  >
                    <XAxis
                      dataKey="category"
                      tick={{ fill: "#A1A1AA", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: "#71717A", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <RechartsTooltip
                      cursor={{ fill: "#27272A", opacity: 0.4 }}
                      contentStyle={{
                        backgroundColor: "#09090B",
                        border: "1px solid #27272A",
                        borderRadius: "8px",
                        fontSize: "12px",
                        color: "#FAFAFA",
                      }}
                    />
                    <Bar
                      dataKey="count"
                      name="Reviews"
                      fill="#10B981"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-[#27272A] bg-[#09090B]/60 py-14 text-center text-xs text-zinc-500">
                Complete study reviews to see category distribution.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 7-Day Habit & Energy Summary Table */}
      <Card className="border border-[#27272A] bg-[#18181B] ring-0">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-sm font-medium text-zinc-100">
              7-Day Habit, Energy &amp; Fitness Log
            </CardTitle>
            <CardDescription className="text-xs text-zinc-400">
              Avg Energy:{" "}
              <span className="font-mono text-zinc-200">
                {data.fitness.averageEnergy ?? "—"}
              </span>{" "}
              · Avg Weight:{" "}
              <span className="font-mono text-zinc-200">
                {data.fitness.averageWeightKg !== null
                  ? `${data.fitness.averageWeightKg} kg`
                  : "—"}
              </span>{" "}
              · Habit Adherence:{" "}
              <span className="font-mono text-amber-300">
                {data.fitness.habitCompletionRate}%
              </span>
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#27272A] font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Energy</th>
                  <th className="py-2 pr-4">Habits</th>
                  <th className="py-2 pr-4">Workout</th>
                  <th className="py-2 pr-4">Nutrition</th>
                  <th className="py-2 text-right">Weight</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#27272A]/60">
                {data.fitness.dailyBreakdown.map((day) => (
                  <tr key={day.date} className="text-zinc-300">
                    <td className="py-2.5 pr-4 font-mono text-zinc-200">
                      {day.date}
                    </td>
                    <td className="py-2.5 pr-4 font-mono">
                      {day.energyRating ? `${day.energyRating}/5` : "—"}
                    </td>
                    <td className="py-2.5 pr-4 font-mono">
                      <span
                        className={cn(
                          day.completedHabitsCount >= day.nonNegotiablesCount
                            ? "text-emerald-300"
                            : "text-zinc-400"
                        )}
                      >
                        {day.completedHabitsCount}/{day.nonNegotiablesCount}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4">
                      {day.hasWorkout ? (
                        <Badge
                          variant="outline"
                          className="border-amber-500/30 bg-amber-500/10 font-mono text-[10px] text-amber-300"
                        >
                          {day.workoutSplit || "Logged"}
                        </Badge>
                      ) : (
                        <span className="text-zinc-600">—</span>
                      )}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-zinc-400">
                      {day.calories > 0 || day.protein > 0
                        ? `${day.calories} kcal · ${day.protein}g`
                        : "—"}
                    </td>
                    <td className="py-2.5 text-right font-mono text-zinc-200">
                      {day.bodyWeightKg !== null
                        ? `${day.bodyWeightKg} kg`
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
