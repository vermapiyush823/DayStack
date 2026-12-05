import { NextResponse, type NextRequest } from "next/server";
import { handleApiError, requireAuth } from "@/lib/api-helpers";
import { DEFAULT_STUDY_TRACKS } from "@/lib/study-utils";
import { createStudyTrackSchema } from "@/lib/validations/study-track";
import { StudyTrack } from "@/models/StudyTrack";

export async function GET() {
  try {
    const { userId, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    let tracks = await StudyTrack.find({ userId })
      .sort({ order: 1, createdAt: 1 })
      .lean();

    if (tracks.length === 0) {
      await StudyTrack.insertMany(
        DEFAULT_STUDY_TRACKS.map((t) => ({
          userId,
          name: t.name,
          color: t.color,
          order: t.order,
        }))
      );
      tracks = await StudyTrack.find({ userId })
        .sort({ order: 1, createdAt: 1 })
        .lean();
    }

    return NextResponse.json({ tracks });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const body = await request.json();
    const parsed = createStudyTrackSchema.parse(body);

    const existingCount =
      parsed.order === undefined
        ? await StudyTrack.countDocuments({ userId })
        : 0;

    const track = await StudyTrack.create({
      userId,
      name: parsed.name,
      color: parsed.color,
      order: parsed.order ?? existingCount,
    });

    return NextResponse.json({ track: track.toObject() }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
