import { NextResponse, type NextRequest } from "next/server";
import {
  getTodayDateString,
  handleApiError,
  parseObjectId,
  requireAuth,
} from "@/lib/api-helpers";
import { isValidDateStr } from "@/lib/study-utils";
import { normalizeWorkTask, type LegacyWorkTaskDoc } from "@/lib/normalizers";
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

    const { localDate, ...rest } = parsed;
    const updateFields: Record<string, unknown> = { ...rest };

    if (parsed.done === true) {
      updateFields.completedDate = isValidDateStr(parsed.completedDate)
        ? parsed.completedDate
        : (localDate ?? getTodayDateString());
    } else if (parsed.done === false) {
      updateFields.completedDate = null;
    }

    const task = await WorkTask.findOneAndUpdate(
      { _id: taskId, userId },
      { $set: updateFields },
      { new: true, runValidators: true }
    ).lean();

    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    return NextResponse.json({
      task: normalizeWorkTask(task as unknown as LegacyWorkTaskDoc),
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
    const taskId = parseObjectId(id);

    const deleted = await WorkTask.findOneAndDelete({
      _id: taskId,
      userId,
    }).lean();

    if (!deleted) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    return NextResponse.json({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
