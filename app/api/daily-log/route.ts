import { format, parseISO, subDays } from "date-fns";
import { NextResponse, type NextRequest } from "next/server";
import {
  getTodayDateString,
  handleApiError,
  requireAuth,
} from "@/lib/api-helpers";
import { upsertDailyLogSchema } from "@/lib/validations/daily-log";
import { dateStringSchema } from "@/lib/validations/work-task";
import { DailyLog } from "@/models/DailyLog";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(request: NextRequest) {
  try {
    const { userId, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const rawDate = request.nextUrl.searchParams.get("date");
    const date = rawDate
      ? dateStringSchema.parse(rawDate)
      : getTodayDateString();

    const startDate = format(subDays(parseISO(date), 29), "yyyy-MM-dd");

    const [existingLog, weightEntries] = await Promise.all([
      DailyLog.findOne({ userId, date }).lean(),
      DailyLog.find({
        userId,
        date: { $gte: startDate, $lte: date },
        bodyWeightKg: { $ne: null },
      })
        .select("date bodyWeightKg -_id")
        .sort({ date: 1 })
        .lean(),
    ]);

    const log = existingLog ?? {
      userId: userId.toString(),
      date,
      energyRating: null,
      bodyWeightKg: null,
      completedHabits: [],
      meals: [],
      workout: {
        splitName: "",
        exercises: [],
      },
    };

    const requestedSplit =
      request.nextUrl.searchParams.get("splitName")?.trim() ||
      log.workout?.splitName?.trim() ||
      "";

    let previousWorkout: {
      date: string;
      splitName: string;
      exercises: { name: string; sets: { reps: number; weightKg: number }[] }[];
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
          exercises: prior.workout.exercises ?? [],
        };
      }
    }

    return NextResponse.json({
      log,
      weightHistory: weightEntries.map((entry) => ({
        date: entry.date,
        bodyWeightKg: entry.bodyWeightKg as number,
      })),
      previousWorkout,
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
    if (parsed.energyRating !== undefined) {
      updateFields.energyRating = parsed.energyRating;
    }
    if (parsed.bodyWeightKg !== undefined) {
      updateFields.bodyWeightKg = parsed.bodyWeightKg;
    }
    if (parsed.completedHabits !== undefined) {
      updateFields.completedHabits = parsed.completedHabits;
    }
    if (parsed.meals !== undefined) {
      updateFields.meals = parsed.meals;
    }
    if (parsed.workout !== undefined) {
      updateFields.workout = parsed.workout;
    }

    const log = await DailyLog.findOneAndUpdate(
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

    return NextResponse.json({ log });
  } catch (error) {
    return handleApiError(error);
  }
}
