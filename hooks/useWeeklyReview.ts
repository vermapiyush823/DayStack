"use client";

import { format } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import { fetchJson } from "@/lib/fetch-json";
import type { WorkTaskDTO } from "./useWorkTasks";

export interface WeeklyReviewResponse {
  range: {
    startDate: string;
    endDate: string;
  };
  work: {
    completedTasks: WorkTaskDTO[];
    completedCount: number;
    totalFocusedMinutes: number;
  };
  study: {
    totalReviews: number;
    reviewsByCategory: { category: string; count: number }[];
  };
  fitness: {
    workoutsLogged: number;
    averageEnergy: number | null;
    averageWeightKg: number | null;
    weightDeltaKg: number | null;
    habitCompletionRate: number;
    dailyBreakdown: {
      date: string;
      energyRating: number | null;
      bodyWeightKg: number | null;
      completedHabitsCount: number;
      nonNegotiablesCount: number;
      hasWorkout: boolean;
      workoutSplit: string | null;
      calories: number;
      protein: number;
    }[];
  };
}

export const WEEKLY_REVIEW_QUERY_KEY = ["weekly-review"] as const;

export function useWeeklyReview() {
  return useQuery({
    queryKey: WEEKLY_REVIEW_QUERY_KEY,
    queryFn: () => {
      const today = format(new Date(), "yyyy-MM-dd");
      return fetchJson<WeeklyReviewResponse>(
        `/api/review/weekly?today=${encodeURIComponent(today)}`
      );
    },
  });
}
