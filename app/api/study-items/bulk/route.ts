import { NextResponse, type NextRequest } from "next/server";
import {
  handleApiError,
  parseObjectId,
  requireAuth,
} from "@/lib/api-helpers";
import { normalizeStudyItem, type LegacyStudyItemDoc } from "@/lib/normalizers";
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
      trackId: trackObjectId,
      title,
      type: parsed.type,
      notes: "",
      link: "",
      pinnedToToday: parsed.pinnedToToday,
      done: false,
      completedDate: null,
    }));

    const inserted = await StudyItem.insertMany(docs);

    return NextResponse.json(
      {
        items: inserted.map((doc) =>
          normalizeStudyItem(doc.toObject() as unknown as LegacyStudyItemDoc)
        ),
        count: inserted.length,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
