import { NextResponse, type NextRequest } from "next/server";
import { handleApiError, requireAuth } from "@/lib/api-helpers";
import { createMealPresetSchema } from "@/lib/validations/meal-preset";
import { MealPreset } from "@/models/MealPreset";

export async function GET() {
  try {
    const { userId, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const rawPresets = await MealPreset.find({ userId })
      .sort({ createdAt: -1 })
      .lean();

    const presets = rawPresets.map((preset) => ({
      ...preset,
      _id: String(preset._id),
      userId: String(preset.userId),
      calories: preset.calories ?? null,
      protein: preset.protein ?? null,
      tag: preset.tag ?? null,
    }));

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
      calories: parsed.calories ?? null,
      protein: parsed.protein ?? null,
      tag: parsed.tag ?? null,
    });

    return NextResponse.json({ preset: preset.toObject() }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
