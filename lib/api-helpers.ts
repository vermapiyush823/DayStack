import { format } from "date-fns";
import mongoose, { Types } from "mongoose";
import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { auth } from "@/auth";
import {
  DEFAULT_NON_NEGOTIABLES,
  DEFAULT_WORKOUT_SPLITS,
} from "@/lib/fitness-utils";
import { connectDB } from "@/lib/mongodb";
import { User, type IUser, type IUserPreferences } from "@/models/User";

const DEFAULT_PREFERENCES: IUserPreferences = {
  contextMode: "normal",
  targetWeightKg: null,
  dailyCalorieTarget: 2400,
  dailyProteinTarget: 160,
  defaultTimerMinutes: 50,
  nonNegotiables: [...DEFAULT_NON_NEGOTIABLES],
  showMacroBars: true,
  workoutSplits: [...DEFAULT_WORKOUT_SPLITS],
};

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
          preferences: DEFAULT_PREFERENCES,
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

  // Backfill default preferences if the Auth.js MongoDB adapter created the user doc directly
  if (!user.preferences) {
    user = await User.findOneAndUpdate(
      { _id: user._id },
      { $set: { preferences: DEFAULT_PREFERENCES } },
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
 * Returns today's local date formatted as YYYY-MM-DD.
 */
export function getTodayDateString(): string {
  return format(new Date(), "yyyy-MM-dd");
}
