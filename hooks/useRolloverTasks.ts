"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { fetchJson } from "@/lib/fetch-json";
import { offlineFetch } from "@/lib/offline-fetch";
import { workTasksQueryKey, type WorkTaskDTO } from "./useWorkTasks";

export const ROLLOVER_QUERY_KEY = ["work-tasks-rollover"] as const;

interface RolloverResponse {
  today: string;
  tasks: WorkTaskDTO[];
}

export type RolloverActionPayload =
  | { taskId: string; action: "move_today" | "backlog" | "drop" }
  | { action: "move_all_today" };

export function useRolloverTasks() {
  return useQuery({
    queryKey: ROLLOVER_QUERY_KEY,
    queryFn: () => fetchJson<RolloverResponse>("/api/work-tasks/rollover"),
  });
}

export function useRolloverAction(todayIso: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: RolloverActionPayload) =>
      offlineFetch("/api/work-tasks/rollover", {
        method: "POST",
        body: payload,
      }),
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: ROLLOVER_QUERY_KEY });
      const previous =
        queryClient.getQueryData<RolloverResponse>(ROLLOVER_QUERY_KEY);

      if (previous) {
        if (payload.action === "move_all_today") {
          queryClient.setQueryData<RolloverResponse>(ROLLOVER_QUERY_KEY, {
            ...previous,
            tasks: [],
          });
        } else {
          queryClient.setQueryData<RolloverResponse>(ROLLOVER_QUERY_KEY, {
            ...previous,
            tasks: previous.tasks.filter((t) => t._id !== payload.taskId),
          });
        }
      }

      return { previous };
    },
    onSuccess: (_data, payload) => {
      if (payload.action === "move_all_today") {
        toast.success("Moved all unfinished tasks to today");
      } else if (payload.action === "move_today") {
        toast.success("Moved task to today");
      } else if (payload.action === "backlog") {
        toast("Moved task to backlog");
      } else {
        toast("Dropped rolled-over task");
      }
    },
    onError: (error, _payload, context) => {
      if (context?.previous) {
        queryClient.setQueryData(ROLLOVER_QUERY_KEY, context.previous);
      }
      toast.error(error.message || "Failed to triage rollover task");
    },
    onSettled: () => {
      if (typeof navigator === "undefined" || navigator.onLine) {
        queryClient.invalidateQueries({ queryKey: ROLLOVER_QUERY_KEY });
        queryClient.invalidateQueries({ queryKey: workTasksQueryKey(todayIso) });
      }
    },
  });
}
