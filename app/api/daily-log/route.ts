import { addDays, format, parseISO, subDays } from "date-fns";
import { NextResponse, type NextRequest } from "next/server";
import {
  getTodayDateString,
  handleApiError,
  requireAuth,
} from "@/lib/api-helpers";
import {
  computeFitnessHeatmapDay,
  isWorkoutLogged,
  type FitnessHeatmapDay,
  type FitnessLogShape,
} from "@/lib/fitness-utils";
import { upsertDailyLogSchema } from "@/lib/validations/daily-log";
import { dateStringSchema } from "@/lib/validations/work-task";
import { DailyLog } from "@/models/DailyLog";

const HEATMAP_DAYS = 84;
const WEIGHT_HISTORY_DAYS = 60;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeDailyLog(
  doc: (FitnessLogShape & { _id?: unknown; userId?: unknown }) | null | undefined,
  userIdStr: string,
  date: string
) {
  const meals = Array.isArray(doc?.meals)
    ? doc.meals.map((m) => ({
        name: m.name,
        calories: m.calories ?? null,
        protein: m.protein ?? null,
        tag: m.tag ?? null,
      }))
    : [];

  const exercises = Array.isArray(doc?.workout?.exercises)
    ? doc.workout.exercises.map((ex) => ({
        name: ex.name,
        sets: Array.isArray(ex.sets)
          ? ex.sets.map((s) => ({
              reps: s.reps ?? null,
              weightKg: s.weightKg ?? null,
            }))
          : [],
      }))
    : [];

  return {
    ...(doc?._id ? { _id: String(doc._id) } : {}),
    userId: doc?.userId ? String(doc.userId) : userIdStr,
    date,
    isRestDay: Boolean(doc?.isRestDay),
    energyRating: doc?.energyRating ?? null,
    bodyWeightKg: doc?.bodyWeightKg ?? null,
    completedHabits: Array.isArray(doc?.completedHabits)
      ? doc.completedHabits
      : [],
    fuelCheck: doc?.fuelCheck ?? null,
    meals,
    workout: {
      logged: isWorkoutLogged(doc?.workout),
      splitName: doc?.workout?.splitName ?? "",
      feel: doc?.workout?.feel ?? null,
      note: doc?.workout?.note ?? "",
      exercises,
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
    const log = normalizeDailyLog(existingLog, userId.toString(), date);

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

    const habitsTotal = Math.max(
      1,
      user.preferences?.nonNegotiables?.length ?? 4
    );

    const heatmap: Record<string, FitnessHeatmapDay> = {};
    for (let i = 0; i < HEATMAP_DAYS; i++) {
      const dateStr = format(addDays(heatmapStartObj, i), "yyyy-MM-dd");
      heatmap[dateStr] = computeFitnessHeatmapDay(
        logsByDate.get(dateStr),
        habitsTotal
      );
    }

    const requestedSplit =
      request.nextUrl.searchParams.get("splitName")?.trim() ||
      log.workout.splitName.trim() ||
      "";

    let previousWorkout: {
      date: string;
      splitName: string;
      exercises: {
        name: string;
        sets: { reps: number | null; weightKg: number | null }[];
      }[];
    } | null = null;

    if (requestedSplit) {
      const prior = await DailyLog.findOne({
        userId,
        date: { $lt: date },
        "workout.splitName": {
          $regex: new RegExp(`^${escapeRegex(requestedSplit)}$`, "i"),
        },
        "workout.exercises.0": { $exists: true },
      })
        .sort({ date: -1 })
        .select("date workout -_id")
        .lean();

      if (prior?.workout) {
        previousWorkout = {
          date: prior.date,
          splitName: prior.workout.splitName ?? requestedSplit,
          exercises: (prior.workout.exercises ?? []).map((ex) => ({
            name: ex.name,
            sets: (ex.sets ?? []).map((s) => ({
              reps: s.reps ?? null,
              weightKg: s.weightKg ?? null,
            })),
          })),
        };
      }
    }

    return NextResponse.json({
      log,
      weightHistory,
      previousWorkout,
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
    if (parsed.isRestDay !== undefined) {
      updateFields.isRestDay = parsed.isRestDay;
    }
    if (parsed.energyRating !== undefined) {
      updateFields.energyRating = parsed.energyRating;
    }
    if (parsed.bodyWeightKg !== undefined) {
      updateFields.bodyWeightKg = parsed.bodyWeightKg;
    }
    if (parsed.completedHabits !== undefined) {
      updateFields.completedHabits = parsed.completedHabits;
    }
    if (parsed.fuelCheck !== undefined) {
      updateFields.fuelCheck = parsed.fuelCheck;
    }
    if (parsed.meals !== undefined) {
      updateFields.meals = parsed.meals;
    }
    if (parsed.workout !== undefined) {
      updateFields.workout = {
        ...parsed.workout,
        logged: isWorkoutLogged(parsed.workout),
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
      log: normalizeDailyLog(saved, userId.toString(), parsed.date),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
