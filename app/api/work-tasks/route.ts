import { format, parseISO, subDays } from "date-fns";
import { NextResponse, type NextRequest } from "next/server";
import {
  getTodayDateString,
  handleApiError,
  requireAuth,
} from "@/lib/api-helpers";
import {
  createWorkTaskSchema,
  dateStringSchema,
} from "@/lib/validations/work-task";
import { WorkTask } from "@/models/WorkTask";

export async function GET(request: NextRequest) {
  try {
    const { userId, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const rawDate = request.nextUrl.searchParams.get("date");
    const date = rawDate
      ? dateStringSchema.parse(rawDate)
      : getTodayDateString();

    const yesterdayDate = format(subDays(parseISO(date), 1), "yyyy-MM-dd");

    const [tasks, yesterdayCompletedTasks] = await Promise.all([
      WorkTask.find({ userId, scheduledDate: date })
        .sort({ isTopThree: -1, createdAt: 1 })
        .lean(),
      WorkTask.find({
        userId,
        scheduledDate: yesterdayDate,
        status: "done",
      })
        .sort({ completedAt: -1, updatedAt: -1 })
        .lean(),
    ]);

    return NextResponse.json({
      date,
      yesterdayDate,
      tasks,
      yesterdayCompletedTasks,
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
    const parsed = createWorkTaskSchema.parse(body);
    const scheduledDate = parsed.scheduledDate ?? getTodayDateString();

    if (parsed.isTopThree) {
      const topThreeCount = await WorkTask.countDocuments({
        userId,
        scheduledDate,
        isTopThree: true,
      });
      if (topThreeCount >= 3) {
        return NextResponse.json(
          { error: "You can only pin up to 3 Top Priorities per day." },
          { status: 400 }
        );
      }
    }

    const task = await WorkTask.create({
      userId,
      title: parsed.title,
      isTopThree: parsed.isTopThree,
      status: parsed.status,
      scheduledDate,
      focusedMinutes: parsed.focusedMinutes,
      completedAt: parsed.status === "done" ? new Date() : null,
    });

    return NextResponse.json({ task: task.toObject() }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
