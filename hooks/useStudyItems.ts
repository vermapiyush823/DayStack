"use client";

import { addDays, format, parseISO } from "date-fns";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { fetchJson } from "@/lib/fetch-json";
import { offlineFetch } from "@/lib/offline-fetch";
import { parseBulkStudyLines } from "@/lib/study-utils";
import type {
  BulkCreateStudyItemsInput,
  CreateStudyItemInput,
  UpdateStudyItemInput,
} from "@/lib/validations/study-item";
import type {
  CreateStudyTrackInput,
  UpdateStudyTrackInput,
} from "@/lib/validations/study-track";
import type {
  StudyConfidence,
  StudyItemStatus,
  StudyItemType,
} from "@/models/StudyItem";

export interface StudyTrackDTO {
  _id: string;
  userId: string;
  name: string;
  color: string;
  order: number;
  createdAt: string;
}

export interface StudyLinkDTO {
  title: string;
  url: string;
}

export interface StudyReviewEntryDTO {
  date: string;
  dateStr?: string;
  confidence: StudyConfidence;
}

export interface StudyItemDTO {
  _id: string;
  userId: string;
  title: string;
  category: string;
  resourceUrl?: string;
  notes?: string;
  confidence: StudyConfidence;
  nextReviewDate?: string;
  trackId: string | null;
  type: StudyItemType;
  status: StudyItemStatus;
  scheduledDate: string | null;
  completedDate: string | null;
  spacedRepetition: boolean;
  recallPrompt: string;
  links: StudyLinkDTO[];
  focusedMinutes: number;
  reviewHistory: StudyReviewEntryDTO[];
  createdAt: string;
  updatedAt: string;
}

export interface HeatmapItemEntry {
  id: string;
  title: string;
  kind: "completed" | "reviewed";
}

export interface HeatmapDayData {
  count: number;
  items: HeatmapItemEntry[];
}

export type StudyHeatmapMap = Record<string, HeatmapDayData>;

export interface StudyItemsResponse {
  today: string;
  items: StudyItemDTO[];
  tracks: StudyTrackDTO[];
  heatmap: StudyHeatmapMap;
}

export const STUDY_ITEMS_QUERY_KEY = ["study-items"] as const;

const CONFIDENCE_INTERVAL_DAYS: Record<StudyConfidence, number> = {
  hard: 1,
  medium: 3,
  easy: 7,
  mastered: 14,
};

export function getLocalTodayDate(): string {
  return format(new Date(), "yyyy-MM-dd");
}

function addHeatmapEntry(
  heatmap: StudyHeatmapMap,
  dateStr: string,
  entry: HeatmapItemEntry
): StudyHeatmapMap {
  const current = heatmap[dateStr] ?? { count: 0, items: [] };
  return {
    ...heatmap,
    [dateStr]: {
      count: current.count + 1,
      items: [...current.items, entry],
    },
  };
}

function removeHeatmapEntry(
  heatmap: StudyHeatmapMap,
  dateStr: string,
  itemId: string,
  kind: "completed" | "reviewed"
): StudyHeatmapMap {
  const current = heatmap[dateStr];
  if (!current) return heatmap;

  const idx = current.items.findIndex(
    (entry) => entry.id === itemId && entry.kind === kind
  );
  if (idx === -1) return heatmap;

  const nextItems = [
    ...current.items.slice(0, idx),
    ...current.items.slice(idx + 1),
  ];

  return {
    ...heatmap,
    [dateStr]: {
      count: Math.max(0, current.count - 1),
      items: nextItems,
    },
  };
}

export function useStudyItems() {
  return useQuery({
    queryKey: STUDY_ITEMS_QUERY_KEY,
    queryFn: () => {
      const localToday = getLocalTodayDate();
      return fetchJson<StudyItemsResponse>(
        `/api/study-items?today=${encodeURIComponent(localToday)}`
      );
    },
  });
}

export function useCreateStudyItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (
      input: Omit<Partial<CreateStudyItemInput>, "title"> & { title: string }
    ) => {
      const localDate = input.localDate ?? getLocalTodayDate();
      return offlineFetch<{ item: StudyItemDTO }>("/api/study-items", {
        method: "POST",
        body: { ...input, localDate },
      });
    },
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: STUDY_ITEMS_QUERY_KEY });
      const previous = queryClient.getQueryData<StudyItemsResponse>(
        STUDY_ITEMS_QUERY_KEY
      );

      if (previous) {
        const nowIso = new Date().toISOString();
        const localToday = input.localDate ?? getLocalTodayDate();
        const status = input.status ?? "backlog";
        const spacedRepetition = input.spacedRepetition ?? false;
        const nextReviewDate =
          spacedRepetition && !input.nextReviewDate
            ? localToday
            : (input.nextReviewDate ?? undefined);
        const scheduledDate =
          status === "today"
            ? (input.scheduledDate ?? localToday)
            : (input.scheduledDate ?? null);
        const completedDate =
          status === "done" ? (input.completedDate ?? localToday) : null;

        const optimisticId = `temp-${Date.now()}`;
        const optimisticItem: StudyItemDTO = {
          _id: optimisticId,
          userId: "optimistic",
          title: input.title,
          category: input.category ?? "General",
          resourceUrl: input.resourceUrl || undefined,
          notes: input.notes || undefined,
          confidence: input.confidence ?? "hard",
          nextReviewDate,
          trackId: input.trackId ?? null,
          type: input.type ?? "concept",
          status,
          scheduledDate,
          completedDate,
          spacedRepetition,
          recallPrompt: input.recallPrompt ?? "",
          links: input.links ?? [],
          focusedMinutes: input.focusedMinutes ?? 0,
          reviewHistory: [],
          createdAt: nowIso,
          updatedAt: nowIso,
        };

        const nextHeatmap =
          status === "done" && completedDate
            ? addHeatmapEntry(previous.heatmap, completedDate, {
                id: optimisticId,
                title: input.title,
                kind: "completed",
              })
            : previous.heatmap;

        queryClient.setQueryData<StudyItemsResponse>(STUDY_ITEMS_QUERY_KEY, {
          ...previous,
          items: [optimisticItem, ...previous.items],
          heatmap: nextHeatmap,
        });
      }

      return { previous };
    },
    onError: (error, _input, context) => {
      if (context?.previous) {
        queryClient.setQueryData(STUDY_ITEMS_QUERY_KEY, context.previous);
      }
      toast.error(error.message || "Could not create study item");
    },
    onSettled: () => {
      if (typeof navigator === "undefined" || navigator.onLine) {
        queryClient.invalidateQueries({ queryKey: STUDY_ITEMS_QUERY_KEY });
      }
    },
  });
}

export function useBulkCreateStudyItems() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: BulkCreateStudyItemsInput) =>
      offlineFetch<{ items: StudyItemDTO[]; count: number }>(
        "/api/study-items/bulk",
        {
          method: "POST",
          body: input,
        }
      ),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: STUDY_ITEMS_QUERY_KEY });
      const previous = queryClient.getQueryData<StudyItemsResponse>(
        STUDY_ITEMS_QUERY_KEY
      );

      if (previous) {
        const titles = parseBulkStudyLines(input.rawText);
        const nowIso = new Date().toISOString();
        const optimisticItems: StudyItemDTO[] = titles.map((title, idx) => ({
          _id: `temp-bulk-${Date.now()}-${idx}`,
          userId: "optimistic",
          title,
          category: "General",
          confidence: "hard",
          nextReviewDate: input.spacedRepetition ? input.localDate : undefined,
          trackId: input.trackId ?? null,
          type: input.type,
          status: input.addToToday ? "today" : "backlog",
          scheduledDate: input.addToToday ? input.localDate : null,
          completedDate: null,
          spacedRepetition: input.spacedRepetition,
          recallPrompt: "",
          links: [],
          focusedMinutes: 0,
          reviewHistory: [],
          createdAt: nowIso,
          updatedAt: nowIso,
        }));

        queryClient.setQueryData<StudyItemsResponse>(STUDY_ITEMS_QUERY_KEY, {
          ...previous,
          items: [...optimisticItems, ...previous.items],
        });
      }

      return { previous };
    },
    onSuccess: (res, input) => {
      const count = res.count ?? parseBulkStudyLines(input.rawText).length;
      toast.success(`Imported ${count} study item${count === 1 ? "" : "s"}`);
    },
    onError: (error, _input, context) => {
      if (context?.previous) {
        queryClient.setQueryData(STUDY_ITEMS_QUERY_KEY, context.previous);
      }
      toast.error(error.message || "Could not bulk import study items");
    },
    onSettled: () => {
      if (typeof navigator === "undefined" || navigator.onLine) {
        queryClient.invalidateQueries({ queryKey: STUDY_ITEMS_QUERY_KEY });
      }
    },
  });
}

export function useUpdateStudyItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: UpdateStudyItemInput;
    }) => {
      const localDate = data.localDate ?? getLocalTodayDate();
      return offlineFetch<{ item: StudyItemDTO }>(`/api/study-items/${id}`, {
        method: "PATCH",
        body: { ...data, localDate },
      });
    },
    onMutate: async ({ id, data }) => {
      await queryClient.cancelQueries({ queryKey: STUDY_ITEMS_QUERY_KEY });
      const previous = queryClient.getQueryData<StudyItemsResponse>(
        STUDY_ITEMS_QUERY_KEY
      );

      if (previous) {
        const existing = previous.items.find((item) => item._id === id);
        let nextHeatmap = previous.heatmap;

        if (existing) {
          const localToday = data.localDate ?? getLocalTodayDate();
          const nextTitle = data.title ?? existing.title;
          const prevCompletedDate = existing.completedDate ?? null;

          let nextCompletedDate = prevCompletedDate;
          if (data.status === "done") {
            nextCompletedDate = data.completedDate ?? localToday;
          } else if (data.status !== undefined) {
            nextCompletedDate = null;
          } else if (data.completedDate !== undefined) {
            nextCompletedDate = data.completedDate;
          }

          if (prevCompletedDate && prevCompletedDate !== nextCompletedDate) {
            nextHeatmap = removeHeatmapEntry(
              nextHeatmap,
              prevCompletedDate,
              id,
              "completed"
            );
          }
          if (nextCompletedDate && nextCompletedDate !== prevCompletedDate) {
            nextHeatmap = addHeatmapEntry(nextHeatmap, nextCompletedDate, {
              id,
              title: nextTitle,
              kind: "completed",
            });
          }
        }

        const localToday = data.localDate ?? getLocalTodayDate();
        queryClient.setQueryData<StudyItemsResponse>(STUDY_ITEMS_QUERY_KEY, {
          ...previous,
          heatmap: nextHeatmap,
          items: previous.items.map((item) => {
            if (item._id !== id) return item;

            const nextStatus = data.status ?? item.status ?? "backlog";
            const nextCompletedDate =
              data.status === "done"
                ? (data.completedDate ?? localToday)
                : data.status !== undefined
                  ? null
                  : data.completedDate !== undefined
                    ? data.completedDate
                    : (item.completedDate ?? null);

            const nextScheduledDate =
              data.scheduledDate !== undefined
                ? data.scheduledDate
                : data.status === "today" && !item.scheduledDate
                  ? localToday
                  : (item.scheduledDate ?? null);

            const nextReviewDate =
              data.nextReviewDate === null
                ? undefined
                : (data.nextReviewDate ??
                  (data.spacedRepetition === true && !item.nextReviewDate
                    ? localToday
                    : item.nextReviewDate));

            const nextFocusedMinutes =
              data.incrementFocusedMinutes !== undefined
                ? (item.focusedMinutes ?? 0) + data.incrementFocusedMinutes
                : (data.focusedMinutes ?? item.focusedMinutes ?? 0);

            return {
              ...item,
              ...data,
              status: nextStatus,
              completedDate: nextCompletedDate,
              scheduledDate: nextScheduledDate,
              trackId:
                data.trackId !== undefined ? data.trackId : (item.trackId ?? null),
              resourceUrl:
                data.resourceUrl === null
                  ? undefined
                  : (data.resourceUrl ?? item.resourceUrl),
              notes:
                data.notes === null ? undefined : (data.notes ?? item.notes),
              recallPrompt:
                data.recallPrompt === null
                  ? ""
                  : (data.recallPrompt ?? item.recallPrompt ?? ""),
              nextReviewDate,
              focusedMinutes: nextFocusedMinutes,
              links: data.links ?? item.links ?? [],
              reviewHistory: item.reviewHistory ?? [],
            };
          }),
        });
      }

      return { previous };
    },
    onError: (error, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(STUDY_ITEMS_QUERY_KEY, context.previous);
      }
      toast.error(error.message || "Could not update study item");
    },
    onSettled: () => {
      if (typeof navigator === "undefined" || navigator.onLine) {
        queryClient.invalidateQueries({ queryKey: STUDY_ITEMS_QUERY_KEY });
        queryClient.invalidateQueries({ queryKey: ["weekly-review"] });
      }
    },
  });
}

export function useDeleteStudyItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (item: StudyItemDTO) =>
      offlineFetch<{ deleted: boolean }>(`/api/study-items/${item._id}`, {
        method: "DELETE",
      }),
    onMutate: async (item) => {
      await queryClient.cancelQueries({ queryKey: STUDY_ITEMS_QUERY_KEY });
      const previous = queryClient.getQueryData<StudyItemsResponse>(
        STUDY_ITEMS_QUERY_KEY
      );

      if (previous) {
        let nextHeatmap = previous.heatmap;
        if (item.completedDate) {
          nextHeatmap = removeHeatmapEntry(
            nextHeatmap,
            item.completedDate,
            item._id,
            "completed"
          );
        }
        queryClient.setQueryData<StudyItemsResponse>(STUDY_ITEMS_QUERY_KEY, {
          ...previous,
          items: previous.items.filter((i) => i._id !== item._id),
          heatmap: nextHeatmap,
        });
      }

      return { previous };
    },
    onSuccess: (_res, deletedItem) => {
      toast("Study topic deleted", {
        description: deletedItem.title,
        action: {
          label: "Undo",
          onClick: async () => {
            try {
              await offlineFetch("/api/study-items", {
                method: "POST",
                body: {
                  title: deletedItem.title,
                  category: deletedItem.category,
                  resourceUrl: deletedItem.resourceUrl ?? "",
                  notes: deletedItem.notes ?? "",
                  confidence: deletedItem.confidence,
                  nextReviewDate: deletedItem.nextReviewDate ?? null,
                  trackId: deletedItem.trackId ?? null,
                  type: deletedItem.type ?? "concept",
                  status: deletedItem.status ?? "backlog",
                  scheduledDate: deletedItem.scheduledDate ?? null,
                  completedDate: deletedItem.completedDate ?? null,
                  spacedRepetition: deletedItem.spacedRepetition ?? false,
                  recallPrompt: deletedItem.recallPrompt ?? "",
                  links: deletedItem.links ?? [],
                  focusedMinutes: deletedItem.focusedMinutes ?? 0,
                  localDate: getLocalTodayDate(),
                },
              });
              if (typeof navigator === "undefined" || navigator.onLine) {
                queryClient.invalidateQueries({
                  queryKey: STUDY_ITEMS_QUERY_KEY,
                });
              }
            } catch (err) {
              toast.error(
                err instanceof Error
                  ? err.message
                  : "Failed to restore study item"
              );
            }
          },
        },
      });
    },
    onError: (error, _item, context) => {
      if (context?.previous) {
        queryClient.setQueryData(STUDY_ITEMS_QUERY_KEY, context.previous);
      }
      toast.error(error.message || "Could not delete study item");
    },
    onSettled: () => {
      if (typeof navigator === "undefined" || navigator.onLine) {
        queryClient.invalidateQueries({ queryKey: STUDY_ITEMS_QUERY_KEY });
        queryClient.invalidateQueries({ queryKey: ["weekly-review"] });
      }
    },
  });
}

export function useReviewStudyItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      confidence,
      localDate,
    }: {
      id: string;
      confidence: StudyConfidence;
      localDate?: string;
    }) => {
      const reviewDate = localDate ?? getLocalTodayDate();
      return offlineFetch<{ item: StudyItemDTO }>(
        `/api/study-items/${id}/review`,
        {
          method: "POST",
          body: { confidence, localDate: reviewDate },
        }
      );
    },
    onMutate: async ({ id, confidence, localDate }) => {
      await queryClient.cancelQueries({ queryKey: STUDY_ITEMS_QUERY_KEY });
      const previous = queryClient.getQueryData<StudyItemsResponse>(
        STUDY_ITEMS_QUERY_KEY
      );

      if (previous) {
        const now = new Date();
        const reviewDate = localDate ?? getLocalTodayDate();
        const nextReviewDate = format(
          addDays(parseISO(reviewDate), CONFIDENCE_INTERVAL_DAYS[confidence]),
          "yyyy-MM-dd"
        );

        const targetItem = previous.items.find((i) => i._id === id);

        const updatedItems = previous.items.map((item) => {
          if (item._id !== id) return item;
          return {
            ...item,
            confidence,
            nextReviewDate,
            spacedRepetition: true,
            reviewHistory: [
              ...(item.reviewHistory ?? []),
              {
                date: now.toISOString(),
                dateStr: reviewDate,
                confidence,
              },
            ],
          };
        });

        const updatedHeatmap = targetItem
          ? addHeatmapEntry(previous.heatmap, reviewDate, {
              id,
              title: targetItem.title,
              kind: "reviewed",
            })
          : previous.heatmap;

        queryClient.setQueryData<StudyItemsResponse>(STUDY_ITEMS_QUERY_KEY, {
          ...previous,
          items: updatedItems,
          heatmap: updatedHeatmap,
        });
      }

      return { previous };
    },
    onSuccess: (_res, { confidence }) => {
      const days = CONFIDENCE_INTERVAL_DAYS[confidence];
      toast.success(`Scheduled next review in +${days}d`);
    },
    onError: (error, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(STUDY_ITEMS_QUERY_KEY, context.previous);
      }
      toast.error(error.message || "Could not record study review");
    },
    onSettled: () => {
      if (typeof navigator === "undefined" || navigator.onLine) {
        queryClient.invalidateQueries({ queryKey: STUDY_ITEMS_QUERY_KEY });
        queryClient.invalidateQueries({ queryKey: ["weekly-review"] });
      }
    },
  });
}

export function useCreateStudyTrack() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateStudyTrackInput) =>
      offlineFetch<{ track: StudyTrackDTO }>("/api/study-tracks", {
        method: "POST",
        body: input,
      }),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: STUDY_ITEMS_QUERY_KEY });
      const previous = queryClient.getQueryData<StudyItemsResponse>(
        STUDY_ITEMS_QUERY_KEY
      );

      if (previous) {
        const optimisticTrack: StudyTrackDTO = {
          _id: `temp-track-${Date.now()}`,
          userId: "optimistic",
          name: input.name,
          color: input.color ?? "#10B981",
          order: input.order ?? previous.tracks.length,
          createdAt: new Date().toISOString(),
        };

        queryClient.setQueryData<StudyItemsResponse>(STUDY_ITEMS_QUERY_KEY, {
          ...previous,
          tracks: [...previous.tracks, optimisticTrack],
        });
      }

      return { previous };
    },
    onError: (error, _input, context) => {
      if (context?.previous) {
        queryClient.setQueryData(STUDY_ITEMS_QUERY_KEY, context.previous);
      }
      toast.error(error.message || "Could not create track");
    },
    onSettled: () => {
      if (typeof navigator === "undefined" || navigator.onLine) {
        queryClient.invalidateQueries({ queryKey: STUDY_ITEMS_QUERY_KEY });
      }
    },
  });
}

export function useUpdateStudyTrack() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: UpdateStudyTrackInput;
    }) =>
      offlineFetch<{ track: StudyTrackDTO }>(`/api/study-tracks/${id}`, {
        method: "PATCH",
        body: data,
      }),
    onMutate: async ({ id, data }) => {
      await queryClient.cancelQueries({ queryKey: STUDY_ITEMS_QUERY_KEY });
      const previous = queryClient.getQueryData<StudyItemsResponse>(
        STUDY_ITEMS_QUERY_KEY
      );

      if (previous) {
        queryClient.setQueryData<StudyItemsResponse>(STUDY_ITEMS_QUERY_KEY, {
          ...previous,
          tracks: previous.tracks.map((track) =>
            track._id === id ? { ...track, ...data } : track
          ),
        });
      }

      return { previous };
    },
    onError: (error, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(STUDY_ITEMS_QUERY_KEY, context.previous);
      }
      toast.error(error.message || "Could not update track");
    },
    onSettled: () => {
      if (typeof navigator === "undefined" || navigator.onLine) {
        queryClient.invalidateQueries({ queryKey: STUDY_ITEMS_QUERY_KEY });
      }
    },
  });
}

export function useDeleteStudyTrack() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (trackId: string) =>
      offlineFetch<{ deleted: boolean }>(`/api/study-tracks/${trackId}`, {
        method: "DELETE",
      }),
    onMutate: async (trackId) => {
      await queryClient.cancelQueries({ queryKey: STUDY_ITEMS_QUERY_KEY });
      const previous = queryClient.getQueryData<StudyItemsResponse>(
        STUDY_ITEMS_QUERY_KEY
      );

      if (previous) {
        queryClient.setQueryData<StudyItemsResponse>(STUDY_ITEMS_QUERY_KEY, {
          ...previous,
          tracks: previous.tracks.filter((t) => t._id !== trackId),
          items: previous.items.map((item) =>
            item.trackId === trackId ? { ...item, trackId: null } : item
          ),
        });
      }

      return { previous };
    },
    onSuccess: () => {
      toast.success("Track deleted — items moved to Uncategorized");
    },
    onError: (error, _trackId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(STUDY_ITEMS_QUERY_KEY, context.previous);
      }
      toast.error(error.message || "Could not delete track");
    },
    onSettled: () => {
      if (typeof navigator === "undefined" || navigator.onLine) {
        queryClient.invalidateQueries({ queryKey: STUDY_ITEMS_QUERY_KEY });
      }
    },
  });
}
