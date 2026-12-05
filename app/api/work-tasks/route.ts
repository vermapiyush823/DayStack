import { NextResponse, type NextRequest } from "next/server";
import {
  getTodayDateString,
  handleApiError,
  requireAuth,
} from "@/lib/api-helpers";
import { normalizeWorkTask, type LegacyWorkTaskDoc } from "@/lib/normalizers";
import { createWorkTaskSchema } from "@/lib/validations/work-task";
import { WorkTask } from "@/models/WorkTask";

export async function GET() {
  try {
    const { userId, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const rawTasks = await WorkTask.find({ userId })
      .sort({ createdAt: -1 })
      .lean();

    const tasks = rawTasks.map((doc) =>
      normalizeWorkTask(doc as unknown as LegacyWorkTaskDoc)
    );

    return NextResponse.json({ tasks });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const body = await request.json();
    const parsed = createWorkTaskSchema.parse(body);

    const localToday = parsed.localDate ?? getTodayDateString();
    const completedDate = parsed.done
      ? (parsed.completedDate ?? localToday)
      : null;

    const task = await WorkTask.create({
      userId,
      title: parsed.title,
      notes: parsed.notes,
      link: parsed.link,
      bucket: parsed.bucket,
      done: parsed.done,
      completedDate,
      scheduledDate:
        parsed.scheduledDate ??
        (parsed.bucket === "today" ? localToday : null),
      pinnedToToday: parsed.pinnedToToday,
    });

    return NextResponse.json(
      { task: normalizeWorkTask(task.toObject() as unknown as LegacyWorkTaskDoc) },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
