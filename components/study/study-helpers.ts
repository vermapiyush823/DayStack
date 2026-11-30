import { format } from "date-fns";
import type { StudyItemDTO, StudyTrackDTO } from "@/hooks/useStudyItems";
import { isValidDateStr } from "@/lib/study-utils";
import type { StudyConfidence, StudyItemType } from "@/models/StudyItem";

export const STUDY_TYPE_META: Record<
  StudyItemType,
  { label: string; badgeClass: string }
> = {
  concept: {
    label: "Concept",
    badgeClass: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  },
  problem: {
    label: "Problem",
    badgeClass: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  },
  resource: {
    label: "Resource",
    badgeClass: "border-sky-500/30 bg-sky-500/10 text-sky-300",
  },
};

export const CONFIDENCE_BADGE: Record<StudyConfidence, string> = {
  hard: "border-rose-500/30 bg-rose-500/10 text-rose-300",
  medium: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  easy: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  mastered: "border-teal-400/30 bg-teal-500/15 text-teal-200",
};

export const REVIEW_CHOICES: {
  confidence: StudyConfidence;
  label: string;
  interval: string;
  btnClass: string;
}[] = [
  {
    confidence: "hard",
    label: "Hard",
    interval: "+1d",
    btnClass:
      "border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20",
  },
  {
    confidence: "medium",
    label: "Medium",
    interval: "+3d",
    btnClass:
      "border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20",
  },
  {
    confidence: "easy",
    label: "Easy",
    interval: "+7d",
    btnClass:
      "border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20",
  },
  {
    confidence: "mastered",
    label: "Mastered",
    interval: "+14d",
    btnClass:
      "border-teal-400/40 bg-teal-500/15 text-teal-200 hover:bg-teal-500/25",
  },
];

export const TRACK_COLOR_PRESETS = [
  "#10B981", // Emerald
  "#3B82F6", // Blue
  "#6366F1", // Indigo
  "#F59E0B", // Amber
  "#EC4899", // Pink
  "#14B8A6", // Teal
  "#8B5CF6", // Violet
  "#EF4444", // Rose
] as const;

export function getReviewEntryDateStr(entry: {
  date: string;
  dateStr?: string;
}): string {
  if (isValidDateStr(entry.dateStr)) {
    return entry.dateStr;
  }
  return format(new Date(entry.date), "yyyy-MM-dd");
}

export function isItemReviewedOnDate(
  item: StudyItemDTO,
  dateStr: string
): boolean {
  const history = item.reviewHistory ?? [];
  return history.some((entry) => getReviewEntryDateStr(entry) === dateStr);
}

export function isItemDueForRevision(
  item: StudyItemDTO,
  localToday: string
): boolean {
  if (!item.spacedRepetition) return false;
  if ((item.status ?? "backlog") === "done") return false;
  const dueDate = item.nextReviewDate ?? localToday;
  return dueDate <= localToday && !isItemReviewedOnDate(item, localToday);
}

export function isItemInTodayQueue(
  item: StudyItemDTO,
  localToday: string
): boolean {
  const status = item.status ?? "backlog";
  if (status === "done") return false;
  if (status === "today") return true;
  return isItemDueForRevision(item, localToday);
}

export function getTrackForItem(
  item: StudyItemDTO,
  tracksMap: Map<string, StudyTrackDTO>
): StudyTrackDTO | null {
  if (!item.trackId) return null;
  return tracksMap.get(item.trackId) ?? null;
}
