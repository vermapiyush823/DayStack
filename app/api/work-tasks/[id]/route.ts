import { NextResponse, type NextRequest } from "next/server";
import {
  handleApiError,
  parseObjectId,
  requireAuth,
} from "@/lib/api-helpers";
import { updateWorkTaskSchema } from "@/lib/validations/work-task";
import { WorkTask } from "@/models/WorkTask";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { userId, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    const taskId = parseObjectId(id);

    const body = await request.json();
    const parsed = updateWorkTaskSchema.parse(body);

    const existing = await WorkTask.findOne({ _id: taskId, userId }).lean();
    if (!existing) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    const targetDate =
      parsed.scheduledDate === undefined
        ? existing.scheduledDate
        : parsed.scheduledDate;

    if (parsed.isTopThree === true && !existing.isTopThree && targetDate) {
      const topThreeCount = await WorkTask.countDocuments({
        userId,
        scheduledDate: targetDate,
        isTopThree: true,
        _id: { $ne: taskId },
      });
      if (topThreeCount >= 3) {
        return NextResponse.json(
          { error: "You can only pin up to 3 Top Priorities per day." },
          { status: 400 }
        );
      }
    }

    const { incrementFocusedMinutes, ...rest } = parsed;
    const updateFields: Record<string, unknown> = { ...rest };

    if (parsed.status !== undefined) {
      updateFields.completedAt = parsed.status === "done" ? new Date() : null;
    }

    if (parsed.scheduledDate === null) {
      updateFields.scheduledDate = undefined;
    }

    const updateQuery: Record<string, unknown> = {};
    if (Object.keys(updateFields).length > 0) {
      updateQuery.$set = updateFields;
    }
    if (incrementFocusedMinutes !== undefined) {
      updateQuery.$inc = { focusedMinutes: incrementFocusedMinutes };
    }

    const task = await WorkTask.findOneAndUpdate(
      { _id: taskId, userId },
      updateQuery,
      { new: true, runValidators: true }
    ).lean();

    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    return NextResponse.json({ task });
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
    const taskId = parseObjectId(id);

    const deleted = await WorkTask.findOneAndDelete({
      _id: taskId,
      userId,
    }).lean();

    if (!deleted) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    return NextResponse.json({ deleted: true, task: deleted });
  } catch (error) {
    return handleApiError(error);
  }
}
