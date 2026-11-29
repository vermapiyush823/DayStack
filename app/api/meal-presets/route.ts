import { NextResponse, type NextRequest } from "next/server";
import { handleApiError, requireAuth } from "@/lib/api-helpers";
import { createMealPresetSchema } from "@/lib/validations/meal-preset";
import { MealPreset } from "@/models/MealPreset";

export async function GET() {
  try {
    const { userId, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const presets = await MealPreset.find({ userId })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({ presets });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const body = await request.json();
    const parsed = createMealPresetSchema.parse(body);

    const preset = await MealPreset.create({
      userId,
      name: parsed.name,
      calories: parsed.calories,
      protein: parsed.protein,
    });

    return NextResponse.json({ preset: preset.toObject() }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
