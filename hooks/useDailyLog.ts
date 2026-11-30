"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { fetchJson } from "@/lib/fetch-json";
import {
  computeFitnessHeatmapDay,
  isWorkoutLogged,
  type FitnessHeatmapDay,
  type FuelCheck,
  type MealTag,
  type WorkoutFeel,
} from "@/lib/fitness-utils";
import { offlineFetch } from "@/lib/offline-fetch";
import type { IUserPreferences } from "@/models/User";
import { USER_PREFERENCES_QUERY_KEY } from "./useUserPreferences";

export interface MealEntryDTO {
  name: string;
  calories?: number | null;
  protein?: number | null;
  tag?: MealTag | null;
}

export interface WorkoutSetDTO {
  reps?: number | null;
  weightKg?: number | null;
}

export interface WorkoutExerciseDTO {
  name: string;
  sets: WorkoutSetDTO[];
}

export interface WorkoutLogDTO {
  logged?: boolean;
  splitName?: string;
  feel?: WorkoutFeel | null;
  note?: string;
  exercises: WorkoutExerciseDTO[];
}

export interface DailyLogDTO {
  _id?: string;
  userId: string;
  date: string;
  isRestDay: boolean;
  energyRating: number | null;
  bodyWeightKg: number | null;
  completedHabits: string[];
  fuelCheck: FuelCheck | null;
  meals: MealEntryDTO[];
  workout: WorkoutLogDTO;
}

export interface WeightPoint {
  date: string;
  bodyWeightKg: number;
}

export interface PreviousWorkout {
  date: string;
  splitName: string;
  exercises: WorkoutExerciseDTO[];
}

export type FitnessHeatmapMap = Record<string, FitnessHeatmapDay>;

export interface DailyLogResponse {
  log: DailyLogDTO;
  weightHistory: WeightPoint[];
  previousWorkout: PreviousWorkout | null;
  heatmap: FitnessHeatmapMap;
}

export interface MealPresetDTO {
  _id: string;
  userId: string;
  name: string;
  calories: number | null;
  protein: number | null;
  tag: MealTag | null;
}

export interface UpdateDailyLogPayload {
  isRestDay?: boolean;
  energyRating?: number | null;
  bodyWeightKg?: number | null;
  completedHabits?: string[];
  fuelCheck?: FuelCheck | null;
  meals?: MealEntryDTO[];
  workout?: WorkoutLogDTO;
}

export interface CreateMealPresetPayload {
  name: string;
  calories?: number | null;
  protein?: number | null;
  tag?: MealTag | null;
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

export function useUpsertDailyLog(date: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdateDailyLogPayload) =>
      offlineFetch<{ log: DailyLogDTO }>("/api/daily-log", {
        method: "PUT",
        body: {
          date,
          ...data,
        },
      }),
    onMutate: async (data) => {
      await queryClient.cancelQueries({ queryKey: ["daily-log", date] });
      const snapshots = queryClient.getQueriesData<DailyLogResponse>({
        queryKey: ["daily-log", date],
      });

      const prefs = queryClient.getQueryData<IUserPreferences>(
        USER_PREFERENCES_QUERY_KEY
      );
      const habitsTotal = Math.max(1, prefs?.nonNegotiables?.length ?? 4);

      queryClient.setQueriesData<DailyLogResponse>(
        { queryKey: ["daily-log", date] },
        (previous) => {
          if (!previous) return previous;

          const nextWorkout: WorkoutLogDTO = data.workout
            ? {
                ...data.workout,
                logged: isWorkoutLogged(data.workout),
              }
            : previous.log.workout;

          const nextLog: DailyLogDTO = {
            ...previous.log,
            ...data,
            workout: nextWorkout,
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

          const updatedHeatmapDay = computeFitnessHeatmapDay(
            nextLog,
            habitsTotal
          );

          return {
            ...previous,
            log: nextLog,
            weightHistory: nextWeightHistory,
            heatmap: {
              ...(previous.heatmap ?? {}),
              [date]: updatedHeatmapDay,
            },
          };
        }
      );

      return { snapshots };
    },
    onError: (error, _data, context) => {
      if (context?.snapshots) {
        for (const [key, snapshot] of context.snapshots) {
          queryClient.setQueryData(key, snapshot);
        }
      }
      toast.error(error.message || "Could not save daily log");
    },
    onSettled: () => {
      if (typeof navigator === "undefined" || navigator.onLine) {
        queryClient.invalidateQueries({ queryKey: ["daily-log", date] });
        queryClient.invalidateQueries({ queryKey: ["weekly-review"] });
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
    mutationFn: (input: CreateMealPresetPayload) =>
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
          name: input.name,
          calories: input.calories ?? null,
          protein: input.protein ?? null,
          tag: input.tag ?? null,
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
