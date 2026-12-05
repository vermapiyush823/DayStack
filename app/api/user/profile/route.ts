import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { handleApiError, requireAuth } from "@/lib/api-helpers";
import { clientPromise } from "@/lib/mongodb";
import { DailyLog } from "@/models/DailyLog";
import { StudyItem } from "@/models/StudyItem";
import { StudyTrack } from "@/models/StudyTrack";
import { User } from "@/models/User";
import { WorkTask } from "@/models/WorkTask";

const updateProfileSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
});

const deleteAccountSchema = z.object({
  confirm: z.literal("DELETE"),
});

export async function GET() {
  try {
    const { userId, user, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const [workTasksCount, studyItemsCount, studyTracksCount, dailyLogsCount] =
      await Promise.all([
        WorkTask.countDocuments({ userId }),
        StudyItem.countDocuments({ userId }),
        StudyTrack.countDocuments({ userId }),
        DailyLog.countDocuments({ userId }),
      ]);

    return NextResponse.json({
      profile: {
        id: String(user._id),
        name: user.name ?? "DayStack User",
        email: user.email,
        image: user.image ?? null,
        createdAt: user.createdAt ? new Date(user.createdAt).toISOString() : null,
      },
      stats: {
        workTasksCount,
        studyItemsCount,
        studyTracksCount,
        dailyLogsCount,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { userId, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const body = await request.json();
    const parsed = updateProfileSchema.parse(body);

    const updated = await User.findOneAndUpdate(
      { _id: userId },
      { $set: { name: parsed.name } },
      { new: true, runValidators: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      profile: {
        id: String(updated._id),
        name: updated.name ?? "DayStack User",
        email: updated.email,
        image: updated.image ?? null,
        createdAt: updated.createdAt
          ? new Date(updated.createdAt).toISOString()
          : null,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { userId, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const body = await request.json();
    deleteAccountSchema.parse(body);

    await Promise.all([
      WorkTask.deleteMany({ userId }),
      StudyItem.deleteMany({ userId }),
      StudyTrack.deleteMany({ userId }),
      DailyLog.deleteMany({ userId }),
      User.deleteOne({ _id: userId }),
    ]);

    // Also clean up any Auth.js MongoDB adapter sessions/accounts if present
    try {
      const client = await clientPromise;
      const db = client.db();
      await Promise.all([
        db.collection("accounts").deleteMany({ userId }),
        db.collection("sessions").deleteMany({ userId }),
      ]);
    } catch {
      // Ignore adapter cleanup errors if running credentials-only without adapter docs
    }

    return NextResponse.json({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
