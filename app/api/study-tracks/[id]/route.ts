import { NextResponse, type NextRequest } from "next/server";
import {
  handleApiError,
  parseObjectId,
  requireAuth,
} from "@/lib/api-helpers";
import { updateStudyTrackSchema } from "@/lib/validations/study-track";
import { StudyItem } from "@/models/StudyItem";
import { StudyTrack } from "@/models/StudyTrack";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { userId, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    const trackId = parseObjectId(id);

    const body = await request.json();
    const parsed = updateStudyTrackSchema.parse(body);

    const track = await StudyTrack.findOneAndUpdate(
      { _id: trackId, userId },
      { $set: parsed },
      { new: true, runValidators: true }
    ).lean();

    if (!track) {
      return NextResponse.json(
        { error: "Study track not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ track });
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
    const trackId = parseObjectId(id);

    const deleted = await StudyTrack.findOneAndDelete({
      _id: trackId,
      userId,
    }).lean();

    if (!deleted) {
      return NextResponse.json(
        { error: "Study track not found" },
        { status: 404 }
      );
    }

    await StudyItem.updateMany(
      { userId, trackId },
      { $set: { trackId: null } }
    );

    return NextResponse.json({ deleted: true, track: deleted });
  } catch (error) {
    return handleApiError(error);
  }
}
