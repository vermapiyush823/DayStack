"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { fetchJson } from "@/lib/fetch-json";
import { offlineFetch } from "@/lib/offline-fetch";
import type {
  MealEntryInput,
  UpdateDailyLogInput,
  WorkoutLogInput,
} from "@/lib/validations/daily-log";
import type { CreateMealPresetInput } from "@/lib/validations/meal-preset";

export interface DailyLogDTO {
  _id?: string;
  userId: string;
  date: string;
  energyRating: number | null;
  bodyWeightKg: number | null;
  completedHabits: string[];
  meals: MealEntryInput[];
  workout: WorkoutLogInput;
}

export interface WeightPoint {
  date: string;
  bodyWeightKg: number;
}

export interface PreviousWorkout {
  date: string;
  splitName: string;
  exercises: WorkoutLogInput["exercises"];
}

export interface DailyLogResponse {
  log: DailyLogDTO;
  weightHistory: WeightPoint[];
  previousWorkout: PreviousWorkout | null;
}

export interface MealPresetDTO {
  _id: string;
  userId: string;
  name: string;
  calories: number;
  protein: number;
}

export function dailyLogQueryKey(date: string, splitName?: string) {
  return ["daily-log", date, splitName?.trim().toLowerCase() ?? ""] as const;
}

export const MEAL_PRESETS_QUERY_KEY = ["meal-presets"] as const;

export function useDailyLog(date: string, splitName?: string) {
  const params = new URLSearchParams({ date });
  if (splitName?.trim()) {
    params.set("splitName", splitName.trim());
  }

  return useQuery({
    queryKey: dailyLogQueryKey(date, splitName),
    queryFn: () =>
      fetchJson<DailyLogResponse>(`/api/daily-log?${params.toString()}`),
  });
}

export function useUpsertDailyLog(date: string, splitName?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdateDailyLogInput) =>
      offlineFetch<{ log: DailyLogDTO }>("/api/daily-log", {
        method: "PUT",
        body: {
          date,
          ...data,
        },
      }),
    onMutate: async (data) => {
      const exactKey = dailyLogQueryKey(date, splitName);
      await queryClient.cancelQueries({ queryKey: ["daily-log", date] });
      const previous = queryClient.getQueryData<DailyLogResponse>(exactKey);

      if (previous) {
        const nextLog: DailyLogDTO = {
          ...previous.log,
          ...data,
          workout: data.workout ?? previous.log.workout,
          meals: data.meals ?? previous.log.meals,
          completedHabits:
            data.completedHabits ?? previous.log.completedHabits,
        };

        let nextWeightHistory = previous.weightHistory;
        if (data.bodyWeightKg !== undefined) {
          const withoutToday = previous.weightHistory.filter(
            (pt) => pt.date !== date
          );
          if (typeof data.bodyWeightKg === "number") {
            nextWeightHistory = [
              ...withoutToday,
              { date, bodyWeightKg: data.bodyWeightKg },
            ].sort((a, b) => a.date.localeCompare(b.date));
          } else {
            nextWeightHistory = withoutToday;
          }
        }

        queryClient.setQueryData<DailyLogResponse>(exactKey, {
          ...previous,
          log: nextLog,
          weightHistory: nextWeightHistory,
        });
      }

      return { previous, exactKey };
    },
    onError: (error, _data, context) => {
      if (context?.previous && context.exactKey) {
        queryClient.setQueryData(context.exactKey, context.previous);
      }
      toast.error(error.message || "Could not save daily log");
    },
    onSettled: () => {
      if (typeof navigator === "undefined" || navigator.onLine) {
        queryClient.invalidateQueries({ queryKey: ["daily-log", date] });
      }
    },
  });
}

export function useMealPresets() {
  return useQuery({
    queryKey: MEAL_PRESETS_QUERY_KEY,
    queryFn: () => fetchJson<{ presets: MealPresetDTO[] }>("/api/meal-presets"),
  });
}

export function useCreateMealPreset() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateMealPresetInput) =>
      offlineFetch<{ preset: MealPresetDTO }>("/api/meal-presets", {
        method: "POST",
        body: input,
      }),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: MEAL_PRESETS_QUERY_KEY });
      const previous = queryClient.getQueryData<{ presets: MealPresetDTO[] }>(
        MEAL_PRESETS_QUERY_KEY
      );

      if (previous) {
        const optimistic: MealPresetDTO = {
          _id: `temp-${Date.now()}`,
          userId: "optimistic",
          ...input,
        };
        queryClient.setQueryData<{ presets: MealPresetDTO[] }>(
          MEAL_PRESETS_QUERY_KEY,
          {
            presets: [optimistic, ...previous.presets],
          }
        );
      }

      return { previous };
    },
    onSuccess: () => {
      toast.success("Meal preset saved");
    },
    onError: (error, _input, context) => {
      if (context?.previous) {
        queryClient.setQueryData(MEAL_PRESETS_QUERY_KEY, context.previous);
      }
      toast.error(error.message || "Could not create meal preset");
    },
    onSettled: () => {
      if (typeof navigator === "undefined" || navigator.onLine) {
        queryClient.invalidateQueries({ queryKey: MEAL_PRESETS_QUERY_KEY });
      }
    },
  });
}

export function useDeleteMealPreset() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      offlineFetch<{ deleted: boolean }>(`/api/meal-presets/${id}`, {
        method: "DELETE",
      }),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: MEAL_PRESETS_QUERY_KEY });
      const previous = queryClient.getQueryData<{ presets: MealPresetDTO[] }>(
        MEAL_PRESETS_QUERY_KEY
      );

      if (previous) {
        queryClient.setQueryData<{ presets: MealPresetDTO[] }>(
          MEAL_PRESETS_QUERY_KEY,
          {
            presets: previous.presets.filter((p) => p._id !== id),
          }
        );
      }

      return { previous };
    },
    onError: (error, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(MEAL_PRESETS_QUERY_KEY, context.previous);
      }
      toast.error(error.message || "Could not delete meal preset");
    },
    onSettled: () => {
      if (typeof navigator === "undefined" || navigator.onLine) {
        queryClient.invalidateQueries({ queryKey: MEAL_PRESETS_QUERY_KEY });
      }
    },
  });
}
