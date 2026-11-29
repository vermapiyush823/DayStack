import { addDays, endOfDay, format, startOfDay, subDays } from "date-fns";
import { NextResponse } from "next/server";
import { handleApiError, requireAuth } from "@/lib/api-helpers";
import { DailyLog } from "@/models/DailyLog";
import { StudyItem } from "@/models/StudyItem";
import { WorkTask } from "@/models/WorkTask";

export async function GET() {
  try {
    const { userId, user, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const now = new Date();
    const windowStartDate = subDays(now, 6);
    const startDate = format(windowStartDate, "yyyy-MM-dd");
    const endDate = format(now, "yyyy-MM-dd");
    const windowStartTs = startOfDay(windowStartDate);
    const windowEndTs = endOfDay(now);

    const days: string[] = [];
    for (let i = 0; i < 7; i++) {
      days.push(format(addDays(windowStartDate, i), "yyyy-MM-dd"));
    }

    const [workTasks, studyItems, dailyLogs, baselineWeightLog] =
      await Promise.all([
        WorkTask.find({
          userId,
          $or: [
            { scheduledDate: { $gte: startDate, $lte: endDate } },
            { completedAt: { $gte: windowStartTs, $lte: windowEndTs } },
          ],
        })
          .sort({ completedAt: -1, updatedAt: -1 })
          .lean(),
        StudyItem.find({ userId }).lean(),
        DailyLog.find({
          userId,
          date: { $gte: startDate, $lte: endDate },
        })
          .sort({ date: 1 })
          .lean(),
        DailyLog.findOne({
          userId,
          date: { $lt: startDate },
          bodyWeightKg: { $ne: null },
        })
          .sort({ date: -1 })
          .select("date bodyWeightKg -_id")
          .lean(),
      ]);

    const completedTasks = workTasks.filter((t) => t.status === "done");
    const totalFocusedMinutes = workTasks.reduce(
      (sum, t) => sum + (t.focusedMinutes ?? 0),
      0
    );

    // Study reviews in the 7-day window + category breakdown
    const categoryCounts = new Map<string, number>();
    let totalReviews = 0;

    for (const item of studyItems) {
      const cat = item.category?.trim() || "General";
      for (const entry of item.reviewHistory ?? []) {
        const entryDate = format(new Date(entry.date), "yyyy-MM-dd");
        if (entryDate >= startDate && entryDate <= endDate) {
          totalReviews += 1;
          categoryCounts.set(cat, (categoryCounts.get(cat) ?? 0) + 1);
        }
      }
    }

    const reviewsByCategory = Array.from(categoryCounts.entries())
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count);

    // Fitness aggregation across the 7 days
    const logsByDate = new Map(dailyLogs.map((log) => [log.date, log]));
    const nonNegotiablesCount = Math.max(
      1,
      user.preferences?.nonNegotiables?.length ?? 4
    );

    let workoutsLogged = 0;
    let energySum = 0;
    let energyCount = 0;
    let weightSum = 0;
    let weightCount = 0;
    let totalHabitsDone = 0;
    const weightsInWindow: number[] = [];

    const dailyBreakdown = days.map((dateStr) => {
      const log = logsByDate.get(dateStr);
      const hasWorkout = Boolean(
        log?.workout?.exercises?.length || log?.workout?.splitName?.trim()
      );
      if (hasWorkout) workoutsLogged += 1;

      if (typeof log?.energyRating === "number") {
        energySum += log.energyRating;
        energyCount += 1;
      }

      if (typeof log?.bodyWeightKg === "number") {
        weightSum += log.bodyWeightKg;
        weightCount += 1;
        weightsInWindow.push(log.bodyWeightKg);
      }

      const completedHabitsCount = log?.completedHabits?.length ?? 0;
      totalHabitsDone += Math.min(completedHabitsCount, nonNegotiablesCount);

      const calories = (log?.meals ?? []).reduce(
        (s, m) => s + (m.calories ?? 0),
        0
      );
      const protein = (log?.meals ?? []).reduce(
        (s, m) => s + (m.protein ?? 0),
        0
      );

      return {
        date: dateStr,
        energyRating: log?.energyRating ?? null,
        bodyWeightKg: log?.bodyWeightKg ?? null,
        completedHabitsCount,
        nonNegotiablesCount,
        hasWorkout,
        workoutSplit: log?.workout?.splitName?.trim() || null,
        calories,
        protein,
      };
    });

    const averageEnergy =
      energyCount > 0 ? Number((energySum / energyCount).toFixed(1)) : null;
    const averageWeightKg =
      weightCount > 0 ? Number((weightSum / weightCount).toFixed(1)) : null;

    let weightDeltaKg: number | null = null;
    if (weightsInWindow.length > 0) {
      const latestWeight = weightsInWindow[weightsInWindow.length - 1];
      const baseline =
        typeof baselineWeightLog?.bodyWeightKg === "number"
          ? baselineWeightLog.bodyWeightKg
          : weightsInWindow.length >= 2
            ? weightsInWindow[0]
            : null;
      if (baseline !== null) {
        weightDeltaKg = Number((latestWeight - baseline).toFixed(1));
      }
    }

    const habitCompletionRate = Math.min(
      100,
      Math.round((totalHabitsDone / (7 * nonNegotiablesCount)) * 100)
    );

    return NextResponse.json({
      range: { startDate, endDate },
      work: {
        completedTasks,
        completedCount: completedTasks.length,
        totalFocusedMinutes,
      },
      study: {
        totalReviews,
        reviewsByCategory,
      },
      fitness: {
        workoutsLogged,
        averageEnergy,
        averageWeightKg,
        weightDeltaKg,
        habitCompletionRate,
        dailyBreakdown,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
