import { addDays, format, parseISO } from "date-fns";
import { NextResponse, type NextRequest } from "next/server";
import {
  getTodayDateString,
  handleApiError,
  parseObjectId,
  requireAuth,
} from "@/lib/api-helpers";
import { reviewStudyItemSchema } from "@/lib/validations/study-item";
import { StudyItem, type StudyConfidence } from "@/models/StudyItem";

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
    const { confidence, localDate } = reviewStudyItemSchema.parse(body);

    const reviewDateStr = localDate ?? getTodayDateString();
    const baseDate = parseISO(reviewDateStr);
    const daysToAdd = CONFIDENCE_INTERVAL_DAYS[confidence];
    const nextReviewDate = format(addDays(baseDate, daysToAdd), "yyyy-MM-dd");

    const item = await StudyItem.findOneAndUpdate(
      { _id: itemId, userId },
      {
        $set: {
          confidence,
          nextReviewDate,
          spacedRepetition: true,
        },
        $push: {
          reviewHistory: {
            date: new Date(),
            dateStr: reviewDateStr,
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
