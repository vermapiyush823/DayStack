import { addDays, format, parseISO, subDays } from "date-fns";
import { NextResponse, type NextRequest } from "next/server";
import {
  getTodayDateString,
  handleApiError,
  parseObjectId,
  requireAuth,
} from "@/lib/api-helpers";
import { isValidDateStr } from "@/lib/study-utils";
import { createStudyItemSchema } from "@/lib/validations/study-item";
import { StudyItem } from "@/models/StudyItem";
import { StudyTrack } from "@/models/StudyTrack";

const HEATMAP_DAYS = 84; // 12 weeks

interface HeatmapItemRef {
  id: string;
  title: string;
  kind: "completed" | "reviewed";
}

interface HeatmapDayEntry {
  count: number;
  items: HeatmapItemRef[];
}

export async function GET(request: NextRequest) {
  try {
    const { userId, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const todayParam =
      request.nextUrl.searchParams.get("today") ??
      request.nextUrl.searchParams.get("localDate");
    const today = isValidDateStr(todayParam)
      ? todayParam
      : getTodayDateString();

    const [rawItems, tracks] = await Promise.all([
      StudyItem.find({ userId }).sort({ createdAt: -1 }).lean(),
      StudyTrack.find({ userId }).sort({ order: 1, createdAt: 1 }).lean(),
    ]);

    // Normalize items safely so legacy documents without new fields render reliably
    const items = rawItems.map((item) => ({
      ...item,
      _id: String(item._id),
      userId: String(item.userId),
      category: item.category || "General",
      confidence: item.confidence ?? "hard",
      trackId: item.trackId ? String(item.trackId) : null,
      type: item.type ?? "concept",
      status: item.status ?? "backlog",
      scheduledDate: item.scheduledDate ?? null,
      completedDate: item.completedDate ?? null,
      spacedRepetition: item.spacedRepetition ?? false,
      recallPrompt: item.recallPrompt ?? "",
      links: Array.isArray(item.links) ? item.links : [],
      focusedMinutes: item.focusedMinutes ?? 0,
      reviewHistory: Array.isArray(item.reviewHistory)
        ? item.reviewHistory
        : [],
    }));

    // Build 84-day (12-week) daily-completion heatmap strictly from completedDate + reviewHistory
    const todayDate = parseISO(today);
    const startDate = subDays(todayDate, HEATMAP_DAYS - 1);
    const startKey = format(startDate, "yyyy-MM-dd");

    const heatmap: Record<string, HeatmapDayEntry> = {};
    for (let i = 0; i < HEATMAP_DAYS; i++) {
      const dateStr = format(addDays(startDate, i), "yyyy-MM-dd");
      heatmap[dateStr] = { count: 0, items: [] };
    }

    for (const item of items) {
      if (
        isValidDateStr(item.completedDate) &&
        item.completedDate >= startKey &&
        item.completedDate <= today &&
        heatmap[item.completedDate]
      ) {
        heatmap[item.completedDate].count += 1;
        heatmap[item.completedDate].items.push({
          id: item._id,
          title: item.title,
          kind: "completed",
        });
      }

      for (const entry of item.reviewHistory) {
        const entryKey = isValidDateStr(entry.dateStr)
          ? entry.dateStr
          : format(new Date(entry.date), "yyyy-MM-dd");
        if (entryKey >= startKey && entryKey <= today && heatmap[entryKey]) {
          heatmap[entryKey].count += 1;
          heatmap[entryKey].items.push({
            id: item._id,
            title: item.title,
            kind: "reviewed",
          });
        }
      }
    }

    return NextResponse.json({
      today,
      items,
      tracks,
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

    const localToday = parsed.localDate ?? getTodayDateString();
    const trackObjectId =
      parsed.trackId && parsed.trackId.length > 0
        ? parseObjectId(parsed.trackId)
        : null;

    const nextReviewDate =
      parsed.spacedRepetition && !parsed.nextReviewDate
        ? localToday
        : parsed.nextReviewDate ?? undefined;

    const scheduledDate =
      parsed.status === "today"
        ? parsed.scheduledDate ?? localToday
        : parsed.scheduledDate ?? null;

    const completedDate =
      parsed.status === "done"
        ? parsed.completedDate ?? localToday
        : null;

    const item = await StudyItem.create({
      userId,
      title: parsed.title,
      category: parsed.category,
      resourceUrl: parsed.resourceUrl || undefined,
      notes: parsed.notes || undefined,
      confidence: parsed.confidence,
      nextReviewDate,
      trackId: trackObjectId,
      type: parsed.type,
      status: parsed.status,
      scheduledDate,
      completedDate,
      spacedRepetition: parsed.spacedRepetition,
      recallPrompt: parsed.recallPrompt,
      links: parsed.links,
      focusedMinutes: parsed.focusedMinutes,
      reviewHistory: [],
    });

    return NextResponse.json({ item: item.toObject() }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
