"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { fetchJson } from "@/lib/fetch-json";
import {
  computeFitnessHeatmapDay,
  type FitnessHeatmapDay,
  type WorkoutFeel,
} from "@/lib/fitness-utils";
import { offlineFetch } from "@/lib/offline-fetch";
import type { IUserPreferences } from "@/models/User";
import { USER_PREFERENCES_QUERY_KEY } from "./useUserPreferences";

export interface LoggedMealDTO {
  name: string;
  calories?: number | null;
  protein?: number | null;
}

export interface CompletedExerciseDTO {
  name: string;
  weightKg?: number | null;
  done: boolean;
}

export interface WorkoutLogDTO {
  completed: boolean;
  splitName: string;
  feel?: WorkoutFeel | null;
  note: string;
  completedExercises: CompletedExerciseDTO[];
}

export interface DailyLogDTO {
  _id?: string;
  userId: string;
  date: string;
  completedEssentials: string[];
  isRestDay: boolean;
  bodyWeightKg: number | null;
  loggedMeals: LoggedMealDTO[];
  workout: WorkoutLogDTO;
}

export interface WeightPoint {
  date: string;
  bodyWeightKg: number;
}

export type FitnessHeatmapMap = Record<string, FitnessHeatmapDay>;

export interface DailyLogResponse {
  log: DailyLogDTO;
  weightHistory: WeightPoint[];
  heatmap: FitnessHeatmapMap;
}

export interface UpdateDailyLogPayload {
  completedEssentials?: string[];
  isRestDay?: boolean;
  bodyWeightKg?: number | null;
  loggedMeals?: LoggedMealDTO[];
  workout?: WorkoutLogDTO;
}

export function dailyLogQueryKey(date: string) {
  return ["daily-log", date] as const;
}

export function useDailyLog(date: string) {
  return useQuery({
    queryKey: dailyLogQueryKey(date),
    queryFn: () =>
      fetchJson<DailyLogResponse>(
        `/api/daily-log?date=${encodeURIComponent(date)}`
      ),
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
      const key = dailyLogQueryKey(date);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<DailyLogResponse>(key);

      const prefs = queryClient.getQueryData<IUserPreferences>(
        USER_PREFERENCES_QUERY_KEY
      );
      const essentialsTotal = Math.max(1, prefs?.essentials?.length ?? 5);

      if (previous) {
        const nextLog: DailyLogDTO = {
          ...previous.log,
          ...data,
          completedEssentials:
            data.completedEssentials ?? previous.log.completedEssentials,
          loggedMeals: data.loggedMeals ?? previous.log.loggedMeals,
          workout: data.workout ?? previous.log.workout,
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
          essentialsTotal
        );

        queryClient.setQueryData<DailyLogResponse>(key, {
          ...previous,
          log: nextLog,
          weightHistory: nextWeightHistory,
          heatmap: {
            ...(previous.heatmap ?? {}),
            [date]: updatedHeatmapDay,
          },
        });
      }

      return { previous };
    },
    onError: (error, _data, context) => {
      if (context?.previous) {
        queryClient.setQueryData(dailyLogQueryKey(date), context.previous);
      }
      toast.error(error.message || "Could not save daily log");
    },
    onSettled: () => {
      if (typeof navigator === "undefined" || navigator.onLine) {
        queryClient.invalidateQueries({ queryKey: dailyLogQueryKey(date) });
      }
    },
  });
}
