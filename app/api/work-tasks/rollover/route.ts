import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  getTodayDateString,
  handleApiError,
  parseObjectId,
  requireAuth,
} from "@/lib/api-helpers";
import { WorkTask } from "@/models/WorkTask";

const rolloverActionSchema = z.discriminatedUnion("action", [
  z.object({
    taskId: z.string().min(1),
    action: z.enum(["move_today", "backlog", "drop"]),
  }),
  z.object({
    action: z.literal("move_all_today"),
  }),
]);

export async function GET() {
  try {
    const { userId, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const today = getTodayDateString();

    const tasks = await WorkTask.find({
      userId,
      status: { $ne: "done" },
      scheduledDate: {
        $type: "string",
        $ne: "",
        $lt: today,
      },
    })
      .sort({ scheduledDate: 1, isTopThree: -1, createdAt: 1 })
      .lean();

    return NextResponse.json({
      today,
      tasks,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const body = await request.json();
    const parsed = rolloverActionSchema.parse(body);
    const today = getTodayDateString();

    if (parsed.action === "move_all_today") {
      const result = await WorkTask.updateMany(
        {
          userId,
          status: { $ne: "done" },
          scheduledDate: {
            $type: "string",
            $ne: "",
            $lt: today,
          },
        },
        {
          $set: {
            scheduledDate: today,
            isTopThree: false,
          },
        }
      );

      return NextResponse.json({
        updatedCount: result.modifiedCount,
        today,
      });
    }

    const taskId = parseObjectId(parsed.taskId);

    if (parsed.action === "drop") {
      const deleted = await WorkTask.findOneAndDelete({
        _id: taskId,
        userId,
      }).lean();

      if (!deleted) {
        return NextResponse.json({ error: "Task not found" }, { status: 404 });
      }
      return NextResponse.json({ deleted: true, task: deleted });
    }

    if (parsed.action === "move_today") {
      const task = await WorkTask.findOneAndUpdate(
        { _id: taskId, userId },
        {
          $set: {
            scheduledDate: today,
            isTopThree: false,
          },
        },
        { new: true, runValidators: true }
      ).lean();

      if (!task) {
        return NextResponse.json({ error: "Task not found" }, { status: 404 });
      }
      return NextResponse.json({ task });
    }

    // action === "backlog": remove scheduledDate so it exits daily rollover queue
    const task = await WorkTask.findOneAndUpdate(
      { _id: taskId, userId },
      {
        $unset: { scheduledDate: 1 },
        $set: { isTopThree: false },
      },
      { new: true }
    ).lean();

    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }
    return NextResponse.json({ task });
  } catch (error) {
    return handleApiError(error);
  }
}
