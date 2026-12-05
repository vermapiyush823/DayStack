import { addDays, format, parseISO, subDays } from "date-fns";
import { NextResponse, type NextRequest } from "next/server";
import {
  getTodayDateString,
  handleApiError,
  parseObjectId,
  requireAuth,
} from "@/lib/api-helpers";
import { normalizeStudyItem, type LegacyStudyItemDoc } from "@/lib/normalizers";
import { DEFAULT_STUDY_TRACKS, isValidDateStr } from "@/lib/study-utils";
import { createStudyItemSchema } from "@/lib/validations/study-item";
import { StudyItem } from "@/models/StudyItem";
import { StudyTrack } from "@/models/StudyTrack";

const HEATMAP_DAYS = 84; // 12 weeks

interface HeatmapItemRef {
  id: string;
  title: string;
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

    const [rawItems, existingTracks] = await Promise.all([
      StudyItem.find({ userId }).sort({ createdAt: -1 }).lean(),
      StudyTrack.find({ userId }).sort({ order: 1, createdAt: 1 }).lean(),
    ]);

    let tracks = existingTracks;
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

    const items = rawItems.map((item) =>
      normalizeStudyItem(item as unknown as LegacyStudyItemDoc)
    );

    const serializedTracks = tracks.map((t) => ({
      _id: String(t._id),
      userId: String(t.userId),
      name: t.name,
      color: t.color,
      order: t.order,
      createdAt: t.createdAt
        ? new Date(t.createdAt).toISOString()
        : new Date().toISOString(),
    }));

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
        item.done &&
        isValidDateStr(item.completedDate) &&
        item.completedDate >= startKey &&
        item.completedDate <= today &&
        heatmap[item.completedDate]
      ) {
        heatmap[item.completedDate].count += 1;
        heatmap[item.completedDate].items.push({
          id: item._id,
          title: item.title,
        });
      }
    }

    return NextResponse.json({
      today,
      items,
      tracks: serializedTracks,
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

    const completedDate = parsed.done
      ? (parsed.completedDate ?? localToday)
      : null;

    const item = await StudyItem.create({
      userId,
      trackId: trackObjectId,
      title: parsed.title,
      type: parsed.type,
      notes: parsed.notes,
      link: parsed.link,
      pinnedToToday: parsed.pinnedToToday,
      done: parsed.done,
      completedDate,
    });

    return NextResponse.json(
      {
        item: normalizeStudyItem(
          item.toObject() as unknown as LegacyStudyItemDoc
        ),
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
