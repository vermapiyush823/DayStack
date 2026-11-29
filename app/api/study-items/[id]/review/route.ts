import { addDays, format } from "date-fns";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  handleApiError,
  parseObjectId,
  requireAuth,
} from "@/lib/api-helpers";
import { studyConfidenceSchema } from "@/lib/validations/study-item";
import { StudyItem, type StudyConfidence } from "@/models/StudyItem";

const reviewBodySchema = z.object({
  confidence: studyConfidenceSchema,
});

const CONFIDENCE_INTERVAL_DAYS: Record<StudyConfidence, number> = {
  hard: 1,
  medium: 3,
  easy: 7,
  mastered: 14,
};

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { userId, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    const itemId = parseObjectId(id);

    const body = await request.json();
    const { confidence } = reviewBodySchema.parse(body);

    const now = new Date();
    const daysToAdd = CONFIDENCE_INTERVAL_DAYS[confidence];
    const nextReviewDate = format(addDays(now, daysToAdd), "yyyy-MM-dd");

    const item = await StudyItem.findOneAndUpdate(
      { _id: itemId, userId },
      {
        $set: {
          confidence,
          nextReviewDate,
        },
        $push: {
          reviewHistory: {
            date: now,
            confidence,
          },
        },
      },
      { new: true, runValidators: true }
    ).lean();

    if (!item) {
      return NextResponse.json(
        { error: "Study item not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ item });
  } catch (error) {
    return handleApiError(error);
  }
}
