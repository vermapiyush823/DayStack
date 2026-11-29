import { NextResponse, type NextRequest } from "next/server";
import {
  handleApiError,
  parseObjectId,
  requireAuth,
} from "@/lib/api-helpers";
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

    const updateFields: Record<string, unknown> = { ...parsed };
    if (parsed.resourceUrl === null || parsed.resourceUrl === "") {
      updateFields.resourceUrl = undefined;
    }
    if (parsed.notes === null) {
      updateFields.notes = undefined;
    }
    if (parsed.nextReviewDate === null) {
      updateFields.nextReviewDate = undefined;
    }

    const item = await StudyItem.findOneAndUpdate(
      { _id: itemId, userId },
      { $set: updateFields },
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
