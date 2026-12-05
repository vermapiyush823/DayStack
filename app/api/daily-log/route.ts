import { addDays, format, parseISO, subDays } from "date-fns";
import { NextResponse, type NextRequest } from "next/server";
import {
  getTodayDateString,
  handleApiError,
  normalizeUserPreferences,
  requireAuth,
} from "@/lib/api-helpers";
import {
  computeFitnessHeatmapDay,
  isWorkoutCompleted,
  type FitnessHeatmapDay,
  type FitnessLogShape,
} from "@/lib/fitness-utils";
import { upsertDailyLogSchema } from "@/lib/validations/daily-log";
import { dateStringSchema } from "@/lib/validations/work-task";
import { DailyLog } from "@/models/DailyLog";

const HEATMAP_DAYS = 84;
const WEIGHT_HISTORY_DAYS = 60;

function normalizeDailyLog(
  doc: (FitnessLogShape & { _id?: unknown; userId?: unknown }) | null | undefined,
  userIdStr: string,
  date: string
) {
  const rawMeals = Array.isArray(doc?.loggedMeals)
    ? doc.loggedMeals
    : Array.isArray(doc?.meals)
      ? doc.meals
      : [];

  const loggedMeals = rawMeals.map((m) => ({
    name: m.name,
    calories: m.calories ?? null,
    protein: m.protein ?? null,
  }));

  const rawExercises = Array.isArray(doc?.workout?.completedExercises)
    ? doc.workout.completedExercises.map((ex) => ({
        name: ex.name,
        weightKg: ex.weightKg ?? null,
        done: Boolean(ex.done),
      }))
    : Array.isArray(doc?.workout?.exercises)
      ? doc.workout.exercises.map((ex) => ({
          name: ex.name,
          weightKg: ex.sets?.[0]?.weightKg ?? null,
          done: true,
        }))
      : [];

  const completedEssentials = Array.isArray(doc?.completedEssentials)
    ? doc.completedEssentials
    : Array.isArray(doc?.completedHabits)
      ? doc.completedHabits
      : [];

  return {
    ...(doc?._id ? { _id: String(doc._id) } : {}),
    userId: doc?.userId ? String(doc.userId) : userIdStr,
    date,
    completedEssentials,
    isRestDay: Boolean(doc?.isRestDay),
    bodyWeightKg:
      typeof doc?.bodyWeightKg === "number" ? doc.bodyWeightKg : null,
    loggedMeals,
    workout: {
      completed: isWorkoutCompleted(doc?.workout),
      splitName: doc?.workout?.splitName ?? "",
      feel: doc?.workout?.feel ?? null,
      note: doc?.workout?.note ?? "",
      completedExercises: rawExercises,
    },
  };
}

export async function GET(request: NextRequest) {
  try {
    const { userId, user, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const rawDate =
      request.nextUrl.searchParams.get("date") ??
      request.nextUrl.searchParams.get("today");
    const date = rawDate
      ? dateStringSchema.parse(rawDate)
      : getTodayDateString();

    const dateObj = parseISO(date);
    const heatmapStartObj = subDays(dateObj, HEATMAP_DAYS - 1);
    const heatmapStartDate = format(heatmapStartObj, "yyyy-MM-dd");
    const weightStartDate = format(
      subDays(dateObj, WEIGHT_HISTORY_DAYS - 1),
      "yyyy-MM-dd"
    );

    const logsInWindow = await DailyLog.find({
      userId,
      date: { $gte: heatmapStartDate, $lte: date },
    })
      .sort({ date: 1 })
      .lean();

    const logsByDate = new Map(logsInWindow.map((doc) => [doc.date, doc]));
    const existingLog = logsByDate.get(date) ?? null;
    const log = normalizeDailyLog(
      existingLog as unknown as FitnessLogShape & {
        _id?: unknown;
        userId?: unknown;
      },
      userId.toString(),
      date
    );

    const weightHistory = logsInWindow
      .filter(
        (entry) =>
          entry.date >= weightStartDate &&
          typeof entry.bodyWeightKg === "number"
      )
      .map((entry) => ({
        date: entry.date,
        bodyWeightKg: entry.bodyWeightKg as number,
      }));

    const prefs = normalizeUserPreferences(
      user.preferences as Parameters<typeof normalizeUserPreferences>[0]
    );
    const essentialsTotal = Math.max(1, prefs.essentials.length);

    const heatmap: Record<string, FitnessHeatmapDay> = {};
    for (let i = 0; i < HEATMAP_DAYS; i++) {
      const dateStr = format(addDays(heatmapStartObj, i), "yyyy-MM-dd");
      heatmap[dateStr] = computeFitnessHeatmapDay(
        logsByDate.get(dateStr) as unknown as FitnessLogShape | undefined,
        essentialsTotal
      );
    }

    return NextResponse.json({
      log,
      weightHistory,
      heatmap,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { userId, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const body = await request.json();
    const parsed = upsertDailyLogSchema.parse(body);

    const updateFields: Record<string, unknown> = {};
    if (parsed.completedEssentials !== undefined) {
      updateFields.completedEssentials = parsed.completedEssentials;
    }
    if (parsed.isRestDay !== undefined) {
      updateFields.isRestDay = parsed.isRestDay;
    }
    if (parsed.bodyWeightKg !== undefined) {
      updateFields.bodyWeightKg = parsed.bodyWeightKg;
    }
    if (parsed.loggedMeals !== undefined) {
      updateFields.loggedMeals = parsed.loggedMeals;
    }
    if (parsed.workout !== undefined) {
      updateFields.workout = {
        ...parsed.workout,
        completed: Boolean(parsed.workout.completed),
      };
    }

    const saved = await DailyLog.findOneAndUpdate(
      { userId, date: parsed.date },
      {
        $set: updateFields,
        $setOnInsert: {
          userId,
          date: parsed.date,
        },
      },
      { upsert: true, new: true, runValidators: true }
    ).lean();

    return NextResponse.json({
      log: normalizeDailyLog(
        saved as unknown as FitnessLogShape & {
          _id?: unknown;
          userId?: unknown;
        },
        userId.toString(),
        parsed.date
      ),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
