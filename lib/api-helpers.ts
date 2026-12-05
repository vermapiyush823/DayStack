import { format } from "date-fns";
import mongoose, { Types } from "mongoose";
import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { auth } from "@/auth";
import {
  DEFAULT_ESSENTIALS,
  DEFAULT_MEAL_STAPLES,
  DEFAULT_WEEKLY_SPLIT,
} from "@/lib/fitness-utils";
import { connectDB } from "@/lib/mongodb";
import { User, type IUser, type IUserPreferences } from "@/models/User";

function cloneDefaultPreferences(): IUserPreferences {
  return {
    essentials: [...DEFAULT_ESSENTIALS],
    weeklySplit: DEFAULT_WEEKLY_SPLIT.map((day) => ({
      ...day,
      exercises: day.exercises.map((ex) => ({ ...ex })),
    })),
    mealStaples: DEFAULT_MEAL_STAPLES.map((m) => ({ ...m })),
    targetWeightKg: null,
  };
}

/**
 * Normalizes user preferences with backwards-compatible fallbacks and seeds
 * clean defaults when arrays are missing or empty.
 */
export function normalizeUserPreferences(
  rawPrefs?: (Partial<IUserPreferences> & { nonNegotiables?: string[] }) | null
): IUserPreferences {
  const defaults = cloneDefaultPreferences();

  const essentials =
    Array.isArray(rawPrefs?.essentials) && rawPrefs.essentials.length > 0
      ? rawPrefs.essentials
      : Array.isArray(rawPrefs?.nonNegotiables) &&
          rawPrefs.nonNegotiables.length > 0
        ? rawPrefs.nonNegotiables
        : defaults.essentials;

  const weeklySplit =
    Array.isArray(rawPrefs?.weeklySplit) && rawPrefs.weeklySplit.length === 7
      ? rawPrefs.weeklySplit
          .map((day) => ({
            dayOfWeek: day.dayOfWeek,
            splitName: day.splitName || "Workout",
            isRestDay: Boolean(day.isRestDay),
            exercises: Array.isArray(day.exercises)
              ? day.exercises.map((ex) => ({
                  name: ex.name,
                  lastWeightKg:
                    typeof ex.lastWeightKg === "number"
                      ? ex.lastWeightKg
                      : null,
                  targetSets: ex.targetSets || "3x10",
                }))
              : [],
          }))
          .sort((a, b) => a.dayOfWeek - b.dayOfWeek)
      : defaults.weeklySplit;

  const mealStaples =
    Array.isArray(rawPrefs?.mealStaples) && rawPrefs.mealStaples.length > 0
      ? rawPrefs.mealStaples.map((m) => ({
          name: m.name,
          note: m.note ?? "",
        }))
      : defaults.mealStaples;

  return {
    essentials,
    weeklySplit,
    mealStaples,
    targetWeightKg:
      typeof rawPrefs?.targetWeightKg === "number"
        ? rawPrefs.targetWeightKg
        : null,
  };
}

type RequireAuthResult =
  | { userId: Types.ObjectId; user: IUser; errorResponse: null }
  | { userId: null; user: null; errorResponse: NextResponse };

/**
 * Verifies the current Auth.js session and resolves the user's MongoDB ObjectId.
 * Returns a standardized 401 NextResponse when unauthenticated.
 */
export async function requireAuth(): Promise<RequireAuthResult> {
  const session = await auth();
  if (!session?.user || (!session.user.id && !session.user.email)) {
    return {
      userId: null,
      user: null,
      errorResponse: NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      ),
    };
  }

  await connectDB();

  let user: IUser | null = null;

  if (session.user.id && Types.ObjectId.isValid(session.user.id)) {
    user = await User.findById(session.user.id);
  }

  if (!user && session.user.email) {
    const normalizedEmail = session.user.email.toLowerCase().trim();
    user = await User.findOneAndUpdate(
      { email: normalizedEmail },
      {
        $setOnInsert: {
          email: normalizedEmail,
          name: session.user.name ?? "DayStack User",
          image: session.user.image ?? undefined,
          preferences: cloneDefaultPreferences(),
        },
      },
      { upsert: true, new: true }
    );
  }

  if (!user) {
    return {
      userId: null,
      user: null,
      errorResponse: NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      ),
    };
  }

  if (!user.preferences) {
    user = await User.findOneAndUpdate(
      { _id: user._id },
      { $set: { preferences: cloneDefaultPreferences() } },
      { new: true }
    );
  }

  if (!user) {
    return {
      userId: null,
      user: null,
      errorResponse: NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      ),
    };
  }

  return {
    userId: user._id as Types.ObjectId,
    user,
    errorResponse: null,
  };
}

/**
 * Maps Zod validation errors, Mongoose CastErrors/ValidationErrors, and unexpected errors
 * to consistent JSON HTTP responses.
 */
export function handleApiError(error: unknown): NextResponse {
  unstable_rethrow(error);

  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: error.flatten(),
      },
      { status: 400 }
    );
  }

  if (error instanceof mongoose.Error.CastError) {
    return NextResponse.json(
      { error: "Invalid identifier or parameter format" },
      { status: 400 }
    );
  }

  if (error instanceof mongoose.Error.ValidationError) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: number }).code === 11000
  ) {
    return NextResponse.json(
      { error: "Resource already exists" },
      { status: 409 }
    );
  }

  console.error("[DayStack API Error]", error);
  return NextResponse.json(
    { error: "Internal server error" },
    { status: 500 }
  );
}

/**
 * Parses a string ID into a MongoDB ObjectId or throws a CastError (mapped to 400).
 */
export function parseObjectId(id: string): Types.ObjectId {
  if (!Types.ObjectId.isValid(id)) {
    throw new mongoose.Error.CastError("ObjectId", id, "_id");
  }
  return new Types.ObjectId(id);
}

/**
 * Fallback local date formatted as YYYY-MM-DD when client does not pass one.
 */
export function getTodayDateString(): string {
  return format(new Date(), "yyyy-MM-dd");
}
