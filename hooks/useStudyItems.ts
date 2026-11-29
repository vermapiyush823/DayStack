"use client";

import { addDays, format } from "date-fns";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { fetchJson } from "@/lib/fetch-json";
import { offlineFetch } from "@/lib/offline-fetch";
import type {
  CreateStudyItemInput,
  UpdateStudyItemInput,
} from "@/lib/validations/study-item";
import type { StudyConfidence } from "@/models/StudyItem";

export interface StudyReviewEntryDTO {
  date: string;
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
  reviewHistory: StudyReviewEntryDTO[];
  createdAt: string;
  updatedAt: string;
}

export interface HeatmapCell {
  date: string;
  count: number;
}

export interface StudyItemsResponse {
  today: string;
  dueCount: number;
  items: StudyItemDTO[];
  heatmap: HeatmapCell[];
}

export const STUDY_ITEMS_QUERY_KEY = ["study-items"] as const;

const CONFIDENCE_INTERVAL_DAYS: Record<StudyConfidence, number> = {
  hard: 1,
  medium: 3,
  easy: 7,
  mastered: 14,
};

export function useStudyItems() {
  return useQuery({
    queryKey: STUDY_ITEMS_QUERY_KEY,
    queryFn: () => fetchJson<StudyItemsResponse>("/api/study-items"),
  });
}

export function useCreateStudyItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (
      input: Omit<Partial<CreateStudyItemInput>, "title"> & { title: string }
    ) =>
      offlineFetch<{ item: StudyItemDTO }>("/api/study-items", {
        method: "POST",
        body: input,
      }),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: STUDY_ITEMS_QUERY_KEY });
      const previous = queryClient.getQueryData<StudyItemsResponse>(
        STUDY_ITEMS_QUERY_KEY
      );

      if (previous) {
        const nowIso = new Date().toISOString();
        const today = previous.today || format(new Date(), "yyyy-MM-dd");
        const nextReviewDate = input.nextReviewDate ?? today;
        const optimisticItem: StudyItemDTO = {
          _id: `temp-${Date.now()}`,
          userId: "optimistic",
          title: input.title,
          category: input.category ?? "General",
          resourceUrl: input.resourceUrl || undefined,
          notes: input.notes || undefined,
          confidence: input.confidence ?? "hard",
          nextReviewDate,
          reviewHistory: [],
          createdAt: nowIso,
          updatedAt: nowIso,
        };

        const isDue = nextReviewDate <= today;
        queryClient.setQueryData<StudyItemsResponse>(STUDY_ITEMS_QUERY_KEY, {
          ...previous,
          dueCount: previous.dueCount + (isDue ? 1 : 0),
          items: [optimisticItem, ...previous.items],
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

export function useUpdateStudyItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: UpdateStudyItemInput;
    }) =>
      offlineFetch<{ item: StudyItemDTO }>(`/api/study-items/${id}`, {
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
          items: previous.items.map((item) =>
            item._id === id
              ? {
                  ...item,
                  ...data,
                  resourceUrl:
                    data.resourceUrl === null
                      ? undefined
                      : (data.resourceUrl ?? item.resourceUrl),
                  notes:
                    data.notes === null
                      ? undefined
                      : (data.notes ?? item.notes),
                  nextReviewDate:
                    data.nextReviewDate === null
                      ? undefined
                      : (data.nextReviewDate ?? item.nextReviewDate),
                  reviewHistory: item.reviewHistory,
                }
              : item
          ),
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
        const remaining = previous.items.filter((i) => i._id !== item._id);
        const today = previous.today;
        queryClient.setQueryData<StudyItemsResponse>(STUDY_ITEMS_QUERY_KEY, {
          ...previous,
          items: remaining,
          dueCount: remaining.filter(
            (i) => (i.nextReviewDate ?? today) <= today
          ).length,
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
                  nextReviewDate: deletedItem.nextReviewDate,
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
    }: {
      id: string;
      confidence: StudyConfidence;
    }) =>
      offlineFetch<{ item: StudyItemDTO }>(`/api/study-items/${id}/review`, {
        method: "POST",
        body: { confidence },
      }),
    onMutate: async ({ id, confidence }) => {
      await queryClient.cancelQueries({ queryKey: STUDY_ITEMS_QUERY_KEY });
      const previous = queryClient.getQueryData<StudyItemsResponse>(
        STUDY_ITEMS_QUERY_KEY
      );

      if (previous) {
        const now = new Date();
        const today = previous.today || format(now, "yyyy-MM-dd");
        const nextReviewDate = format(
          addDays(now, CONFIDENCE_INTERVAL_DAYS[confidence]),
          "yyyy-MM-dd"
        );

        const updatedItems = previous.items.map((item) => {
          if (item._id !== id) return item;
          return {
            ...item,
            confidence,
            nextReviewDate,
            reviewHistory: [
              ...item.reviewHistory,
              { date: now.toISOString(), confidence },
            ],
          };
        });

        const updatedHeatmap = previous.heatmap.map((cell) =>
          cell.date === today ? { ...cell, count: cell.count + 1 } : cell
        );

        queryClient.setQueryData<StudyItemsResponse>(STUDY_ITEMS_QUERY_KEY, {
          ...previous,
          items: updatedItems,
          dueCount: updatedItems.filter(
            (i) => (i.nextReviewDate ?? today) <= today
          ).length,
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
      }
    },
  });
}
