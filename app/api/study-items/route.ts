import { addDays, format, subDays } from "date-fns";
import { NextResponse, type NextRequest } from "next/server";
import {
  getTodayDateString,
  handleApiError,
  requireAuth,
} from "@/lib/api-helpers";
import { createStudyItemSchema } from "@/lib/validations/study-item";
import { StudyItem } from "@/models/StudyItem";

const HEATMAP_DAYS = 84; // 12 weeks

export async function GET() {
  try {
    const { userId, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const today = getTodayDateString();
    const rawItems = await StudyItem.find({ userId }).lean();

    // Sort so items due today or earlier appear first, then upcoming by nextReviewDate
    const items = [...rawItems].sort((a, b) => {
      const aDate = a.nextReviewDate ?? today;
      const bDate = b.nextReviewDate ?? today;
      const aDue = aDate <= today;
      const bDue = bDate <= today;

      if (aDue !== bDue) {
        return aDue ? -1 : 1;
      }
      if (aDate !== bDate) {
        return aDate.localeCompare(bDate);
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    const dueCount = items.filter(
      (item) => (item.nextReviewDate ?? today) <= today
    ).length;

    // Build 84-day (12-week) review heatmap counts
    const start = subDays(new Date(), HEATMAP_DAYS - 1);
    const startKey = format(start, "yyyy-MM-dd");
    const countsByDate = new Map<string, number>();

    for (const item of items) {
      for (const entry of item.reviewHistory ?? []) {
        const entryKey = format(new Date(entry.date), "yyyy-MM-dd");
        if (entryKey >= startKey && entryKey <= today) {
          countsByDate.set(entryKey, (countsByDate.get(entryKey) ?? 0) + 1);
        }
      }
    }

    const heatmap: { date: string; count: number }[] = [];
    for (let i = 0; i < HEATMAP_DAYS; i++) {
      const dateStr = format(addDays(start, i), "yyyy-MM-dd");
      heatmap.push({
        date: dateStr,
        count: countsByDate.get(dateStr) ?? 0,
      });
    }

    return NextResponse.json({
      today,
      dueCount,
      items,
      heatmap,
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
    const parsed = createStudyItemSchema.parse(body);

    const item = await StudyItem.create({
      userId,
      title: parsed.title,
      category: parsed.category,
      resourceUrl: parsed.resourceUrl || undefined,
      notes: parsed.notes || undefined,
      confidence: parsed.confidence,
      nextReviewDate: parsed.nextReviewDate ?? getTodayDateString(),
      reviewHistory: [],
    });

    return NextResponse.json({ item: item.toObject() }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
