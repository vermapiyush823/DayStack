import { format } from "date-fns";
import type { StudyItemType } from "@/lib/study-utils";
import type { WorkTaskBucket } from "@/lib/work-utils";

export interface LegacyWorkTaskDoc {
  _id: unknown;
  userId: unknown;
  title: string;
  notes?: string;
  link?: string;
  bucket?: WorkTaskBucket;
  done?: boolean;
  status?: string;
  completedDate?: string | null;
  completedAt?: Date | string | null;
  scheduledDate?: string | null;
  pinnedToToday?: boolean;
  isTopThree?: boolean;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export function normalizeWorkTask(doc: LegacyWorkTaskDoc) {
  const done =
    typeof doc.done === "boolean" ? doc.done : doc.status === "done";
  const bucket: WorkTaskBucket =
    doc.bucket && ["today", "upcoming", "idea"].includes(doc.bucket)
      ? doc.bucket
      : "today";
  const pinnedToToday =
    typeof doc.pinnedToToday === "boolean"
      ? doc.pinnedToToday
      : Boolean(doc.isTopThree);
  const completedDate =
    doc.completedDate ??
    (done && doc.completedAt
      ? format(new Date(doc.completedAt), "yyyy-MM-dd")
      : null);

  return {
    _id: String(doc._id),
    userId: String(doc.userId),
    title: doc.title,
    notes: doc.notes ?? "",
    link: doc.link ?? "",
    bucket,
    done,
    completedDate,
    scheduledDate: doc.scheduledDate ?? null,
    pinnedToToday,
    createdAt: doc.createdAt
      ? new Date(doc.createdAt).toISOString()
      : new Date().toISOString(),
    updatedAt: doc.updatedAt
      ? new Date(doc.updatedAt).toISOString()
      : new Date().toISOString(),
  };
}

export interface LegacyStudyItemDoc {
  _id: unknown;
  userId: unknown;
  trackId?: unknown;
  title: string;
  type?: StudyItemType;
  notes?: string;
  link?: string;
  resourceUrl?: string;
  links?: Array<{ title?: string; url?: string }>;
  pinnedToToday?: boolean;
  done?: boolean;
  status?: string;
  completedDate?: string | null;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export function normalizeStudyItem(item: LegacyStudyItemDoc) {
  const done =
    typeof item.done === "boolean" ? item.done : item.status === "done";
  const pinnedToToday =
    typeof item.pinnedToToday === "boolean"
      ? item.pinnedToToday
      : item.status === "today";
  const link =
    item.link ||
    item.resourceUrl ||
    (Array.isArray(item.links) && item.links[0]?.url) ||
    "";

  return {
    _id: String(item._id),
    userId: String(item.userId),
    trackId: item.trackId ? String(item.trackId) : null,
    title: item.title,
    type: item.type ?? "concept",
    notes: item.notes ?? "",
    link,
    pinnedToToday,
    done,
    completedDate: item.completedDate ?? null,
    createdAt: item.createdAt
      ? new Date(item.createdAt).toISOString()
      : new Date().toISOString(),
    updatedAt: item.updatedAt
      ? new Date(item.updatedAt).toISOString()
      : new Date().toISOString(),
  };
}
