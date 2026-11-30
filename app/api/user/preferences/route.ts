import { NextResponse, type NextRequest } from "next/server";
import { handleApiError, requireAuth } from "@/lib/api-helpers";
import {
  DEFAULT_NON_NEGOTIABLES,
  DEFAULT_WORKOUT_SPLITS,
} from "@/lib/fitness-utils";
import { updateUserPreferencesSchema } from "@/lib/validations/user";
import { User, type IUserPreferences } from "@/models/User";

function normalizePreferences(
  prefs: Partial<IUserPreferences> | undefined
): IUserPreferences {
  return {
    contextMode: prefs?.contextMode ?? "normal",
    targetWeightKg: prefs?.targetWeightKg ?? null,
    dailyCalorieTarget: prefs?.dailyCalorieTarget ?? 2400,
    dailyProteinTarget: prefs?.dailyProteinTarget ?? 160,
    defaultTimerMinutes: prefs?.defaultTimerMinutes ?? 50,
    nonNegotiables:
      Array.isArray(prefs?.nonNegotiables) && prefs.nonNegotiables.length > 0
        ? prefs.nonNegotiables
        : [...DEFAULT_NON_NEGOTIABLES],
    showMacroBars: prefs?.showMacroBars ?? true,
    workoutSplits:
      Array.isArray(prefs?.workoutSplits) && prefs.workoutSplits.length > 0
        ? prefs.workoutSplits
        : [...DEFAULT_WORKOUT_SPLITS],
  };
}

export async function GET() {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    return NextResponse.json({
      preferences: normalizePreferences(user.preferences),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { userId, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const body = await request.json();
    const parsed = updateUserPreferencesSchema.parse(body);

    const updateSet: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (value !== undefined) {
        updateSet[`preferences.${key}`] = value;
      }
    }

    const updated = await User.findOneAndUpdate(
      { _id: userId },
      { $set: updateSet },
      { new: true, runValidators: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      preferences: normalizePreferences(updated.preferences),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
