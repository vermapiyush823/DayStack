import { NextResponse, type NextRequest } from "next/server";
import {
  getTodayDateString,
  handleApiError,
  parseObjectId,
  requireAuth,
} from "@/lib/api-helpers";
import { isValidDateStr } from "@/lib/study-utils";
import { updateStudyItemSchema } from "@/lib/validations/study-item";
import { StudyItem } from "@/models/StudyItem";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { userId, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    const itemId = parseObjectId(id);

    const body = await request.json();
    const parsed = updateStudyItemSchema.parse(body);

    const existing = await StudyItem.findOne({ _id: itemId, userId }).lean();
    if (!existing) {
      return NextResponse.json(
        { error: "Study item not found" },
        { status: 404 }
      );
    }

    const { incrementFocusedMinutes, localDate, ...rest } = parsed;
    const setFields: Record<string, unknown> = { ...rest };
    const unsetFields: Record<string, 1> = {};

    if (parsed.resourceUrl === null || parsed.resourceUrl === "") {
      delete setFields.resourceUrl;
      unsetFields.resourceUrl = 1;
    }
    if (parsed.notes === null) {
      delete setFields.notes;
      unsetFields.notes = 1;
    }
    if (parsed.nextReviewDate === null) {
      delete setFields.nextReviewDate;
      unsetFields.nextReviewDate = 1;
    }

    if (parsed.trackId !== undefined) {
      setFields.trackId =
        parsed.trackId && parsed.trackId.length > 0
          ? parseObjectId(parsed.trackId)
          : null;
    }

    if (parsed.recallPrompt === null) {
      setFields.recallPrompt = "";
    }

    if (
      parsed.spacedRepetition === true &&
      parsed.nextReviewDate === undefined &&
      !existing.nextReviewDate
    ) {
      setFields.nextReviewDate = localDate ?? getTodayDateString();
    }

    if (parsed.status === "done") {
      setFields.completedDate = isValidDateStr(parsed.completedDate)
        ? parsed.completedDate
        : localDate ?? getTodayDateString();
    } else if (parsed.status !== undefined) {
      setFields.completedDate = null;
      if (
        parsed.status === "today" &&
        parsed.scheduledDate === undefined &&
        !existing.scheduledDate
      ) {
        setFields.scheduledDate = localDate ?? getTodayDateString();
      }
    }

    const updateQuery: Record<string, unknown> = {};
    if (Object.keys(setFields).length > 0) {
      updateQuery.$set = setFields;
    }
    if (Object.keys(unsetFields).length > 0) {
      updateQuery.$unset = unsetFields;
    }
    if (incrementFocusedMinutes !== undefined) {
      updateQuery.$inc = { focusedMinutes: incrementFocusedMinutes };
    }

    const item = await StudyItem.findOneAndUpdate(
      { _id: itemId, userId },
      updateQuery,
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

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { userId, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    const itemId = parseObjectId(id);

    const deleted = await StudyItem.findOneAndDelete({
      _id: itemId,
      userId,
    }).lean();

    if (!deleted) {
      return NextResponse.json(
        { error: "Study item not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ deleted: true, item: deleted });
  } catch (error) {
    return handleApiError(error);
  }
}
