import { NextResponse, type NextRequest } from "next/server";
import {
  handleApiError,
  parseObjectId,
  requireAuth,
} from "@/lib/api-helpers";
import { MealPreset } from "@/models/MealPreset";

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { userId, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    const presetId = parseObjectId(id);

    const deleted = await MealPreset.findOneAndDelete({
      _id: presetId,
      userId,
    }).lean();

    if (!deleted) {
      return NextResponse.json(
        { error: "Meal preset not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ deleted: true, preset: deleted });
  } catch (error) {
    return handleApiError(error);
  }
}
