import { NextResponse, type NextRequest } from "next/server";
import { handleApiError, requireAuth } from "@/lib/api-helpers";
import { updateUserPreferencesSchema } from "@/lib/validations/user";
import { User } from "@/models/User";

export async function GET() {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    return NextResponse.json({ preferences: user.preferences });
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

    return NextResponse.json({ preferences: updated.preferences });
  } catch (error) {
    return handleApiError(error);
  }
}
