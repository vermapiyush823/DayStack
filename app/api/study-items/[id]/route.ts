import { NextResponse, type NextRequest } from "next/server";
import {
  getTodayDateString,
  handleApiError,
  parseObjectId,
  requireAuth,
} from "@/lib/api-helpers";
import { normalizeStudyItem, type LegacyStudyItemDoc } from "@/lib/normalizers";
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

    const { localDate, ...rest } = parsed;
    const setFields: Record<string, unknown> = { ...rest };

    if (parsed.notes === null) {
      setFields.notes = "";
    }
    if (parsed.link === null) {
      setFields.link = "";
    }

    if (parsed.trackId !== undefined) {
      setFields.trackId =
        parsed.trackId && parsed.trackId.length > 0
          ? parseObjectId(parsed.trackId)
          : null;
    }

    if (parsed.done === true) {
      setFields.completedDate = isValidDateStr(parsed.completedDate)
        ? parsed.completedDate
        : (localDate ?? getTodayDateString());
    } else if (parsed.done === false) {
      setFields.completedDate = null;
    }

    const item = await StudyItem.findOneAndUpdate(
      { _id: itemId, userId },
      { $set: setFields },
      { new: true, runValidators: true }
    ).lean();

    if (!item) {
      return NextResponse.json(
        { error: "Study item not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      item: normalizeStudyItem(item as unknown as LegacyStudyItemDoc),
    });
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

    return NextResponse.json({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
