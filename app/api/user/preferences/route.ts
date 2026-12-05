import { NextResponse, type NextRequest } from "next/server";
import {
  handleApiError,
  normalizeUserPreferences,
  requireAuth,
} from "@/lib/api-helpers";
import { updateUserPreferencesSchema } from "@/lib/validations/user";
import { User } from "@/models/User";

export async function GET() {
  try {
    const { userId, user, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const normalized = normalizeUserPreferences(
      user.preferences as Parameters<typeof normalizeUserPreferences>[0]
    );

    // Persist seeded defaults on first load if new fields are missing
    const rawPrefs = user.preferences as unknown as
      | Record<string, unknown>
      | undefined;
    const needsSeed =
      !rawPrefs ||
      !Array.isArray(rawPrefs.essentials) ||
      rawPrefs.essentials.length === 0 ||
      !Array.isArray(rawPrefs.weeklySplit) ||
      rawPrefs.weeklySplit.length !== 7 ||
      !Array.isArray(rawPrefs.mealStaples) ||
      rawPrefs.mealStaples.length === 0;

    if (needsSeed) {
      await User.updateOne(
        { _id: userId },
        {
          $set: {
            "preferences.essentials": normalized.essentials,
            "preferences.weeklySplit": normalized.weeklySplit,
            "preferences.mealStaples": normalized.mealStaples,
          },
        }
      );
    }

    return NextResponse.json({ preferences: normalized });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { userId, user, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const body = await request.json();
    const parsed = updateUserPreferencesSchema.parse(body);

    const existingPrefs = normalizeUserPreferences(
      user.preferences as Parameters<typeof normalizeUserPreferences>[0]
    );
    const nextPrefs = normalizeUserPreferences({
      ...existingPrefs,
      ...parsed,
    });

    const updated = await User.findOneAndUpdate(
      { _id: userId },
      { $set: { preferences: nextPrefs } },
      { new: true, runValidators: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      preferences: normalizeUserPreferences(
        updated.preferences as Parameters<typeof normalizeUserPreferences>[0]
      ),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
