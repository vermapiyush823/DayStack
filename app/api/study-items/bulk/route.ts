import { NextResponse, type NextRequest } from "next/server";
import {
  handleApiError,
  parseObjectId,
  requireAuth,
} from "@/lib/api-helpers";
import { parseBulkStudyLines } from "@/lib/study-utils";
import { bulkCreateStudyItemsSchema } from "@/lib/validations/study-item";
import { StudyItem } from "@/models/StudyItem";

export async function POST(request: NextRequest) {
  try {
    const { userId, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const body = await request.json();
    const parsed = bulkCreateStudyItemsSchema.parse(body);

    const titles = parseBulkStudyLines(parsed.rawText);
    if (titles.length === 0) {
      return NextResponse.json(
        { error: "No valid study items detected" },
        { status: 400 }
      );
    }

    const trackObjectId =
      parsed.trackId && parsed.trackId.length > 0
        ? parseObjectId(parsed.trackId)
        : null;

    const docs = titles.map((title) => ({
      userId,
      title,
      category: "General",
      trackId: trackObjectId,
      type: parsed.type,
      status: parsed.addToToday ? ("today" as const) : ("backlog" as const),
      scheduledDate: parsed.addToToday ? parsed.localDate : null,
      completedDate: null,
      spacedRepetition: parsed.spacedRepetition,
      nextReviewDate: parsed.spacedRepetition ? parsed.localDate : undefined,
      confidence: "hard" as const,
      recallPrompt: "",
      links: [],
      focusedMinutes: 0,
      reviewHistory: [],
    }));

    const inserted = await StudyItem.insertMany(docs);

    return NextResponse.json(
      {
        items: inserted.map((doc) => doc.toObject()),
        count: inserted.length,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
