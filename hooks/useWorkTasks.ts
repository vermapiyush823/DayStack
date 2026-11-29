"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { fetchJson } from "@/lib/fetch-json";
import { offlineFetch } from "@/lib/offline-fetch";
import type {
  CreateWorkTaskInput,
  UpdateWorkTaskInput,
} from "@/lib/validations/work-task";
import type { WorkTaskStatus } from "@/models/WorkTask";

export interface WorkTaskDTO {
  _id: string;
  userId: string;
  title: string;
  isTopThree: boolean;
  status: WorkTaskStatus;
  scheduledDate?: string;
  focusedMinutes: number;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WorkTasksResponse {
  date: string;
  yesterdayDate: string;
  tasks: WorkTaskDTO[];
  yesterdayCompletedTasks: WorkTaskDTO[];
}

export function workTasksQueryKey(date: string) {
  return ["work-tasks", date] as const;
}

export function useWorkTasks(date: string) {
  return useQuery({
    queryKey: workTasksQueryKey(date),
    queryFn: () =>
      fetchJson<WorkTasksResponse>(
        `/api/work-tasks?date=${encodeURIComponent(date)}`
      ),
  });
}

export function useCreateWorkTask(date: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: Partial<CreateWorkTaskInput> & { title: string }) =>
      offlineFetch<{ task: WorkTaskDTO }>("/api/work-tasks", {
        method: "POST",
        body: {
          scheduledDate: date,
          ...input,
        },
      }),
    onMutate: async (input) => {
      const key = workTasksQueryKey(date);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<WorkTasksResponse>(key);

      if (previous) {
        const nowIso = new Date().toISOString();
        const optimisticTask: WorkTaskDTO = {
          _id: `temp-${Date.now()}`,
          userId: "optimistic",
          title: input.title,
          isTopThree: Boolean(input.isTopThree),
          status: input.status ?? "todo",
          scheduledDate: input.scheduledDate ?? date,
          focusedMinutes: input.focusedMinutes ?? 0,
          completedAt: input.status === "done" ? nowIso : null,
          createdAt: nowIso,
          updatedAt: nowIso,
        };

        queryClient.setQueryData<WorkTasksResponse>(key, {
          ...previous,
          tasks: [...previous.tasks, optimisticTask],
        });
      }

      return { previous };
    },
    onError: (error, _input, context) => {
      if (context?.previous) {
        queryClient.setQueryData(workTasksQueryKey(date), context.previous);
      }
      toast.error(error.message || "Could not create task");
    },
    onSettled: () => {
      if (typeof navigator === "undefined" || navigator.onLine) {
        queryClient.invalidateQueries({ queryKey: workTasksQueryKey(date) });
      }
    },
  });
}

export function useUpdateWorkTask(date: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: UpdateWorkTaskInput;
    }) =>
      offlineFetch<{ task: WorkTaskDTO }>(`/api/work-tasks/${id}`, {
        method: "PATCH",
        body: data,
      }),
    onMutate: async ({ id, data }) => {
      const key = workTasksQueryKey(date);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<WorkTasksResponse>(key);

      if (previous) {
        if (data.isTopThree === true) {
          const existingTopThreeCount = previous.tasks.filter(
            (t) => t.isTopThree && t._id !== id
          ).length;
          if (existingTopThreeCount >= 3) {
            throw new Error("Top 3 limit reached — unstar one first.");
          }
        }

        queryClient.setQueryData<WorkTasksResponse>(key, {
          ...previous,
          tasks: previous.tasks.map((task) => {
            if (task._id !== id) return task;
            const nextStatus = data.status ?? task.status;
            const nextFocused =
              data.incrementFocusedMinutes !== undefined
                ? task.focusedMinutes + data.incrementFocusedMinutes
                : (data.focusedMinutes ?? task.focusedMinutes);

            return {
              ...task,
              ...data,
              focusedMinutes: nextFocused,
              scheduledDate:
                data.scheduledDate === null
                  ? undefined
                  : (data.scheduledDate ?? task.scheduledDate),
              completedAt:
                data.status !== undefined
                  ? nextStatus === "done"
                    ? new Date().toISOString()
                    : null
                  : task.completedAt,
            };
          }),
        });
      }

      return { previous };
    },
    onError: (error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(workTasksQueryKey(date), context.previous);
      }
      toast.error(error.message || "Could not update task");
    },
    onSettled: () => {
      if (typeof navigator === "undefined" || navigator.onLine) {
        queryClient.invalidateQueries({ queryKey: workTasksQueryKey(date) });
      }
    },
  });
}

export function useDeleteWorkTask(date: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (task: WorkTaskDTO) =>
      offlineFetch<{ deleted: boolean }>(`/api/work-tasks/${task._id}`, {
        method: "DELETE",
      }),
    onMutate: async (task) => {
      const key = workTasksQueryKey(date);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<WorkTasksResponse>(key);

      if (previous) {
        queryClient.setQueryData<WorkTasksResponse>(key, {
          ...previous,
          tasks: previous.tasks.filter((t) => t._id !== task._id),
        });
      }

      return { previous };
    },
    onSuccess: (_res, deletedTask) => {
      toast("Task deleted", {
        description: deletedTask.title,
        action: {
          label: "Undo",
          onClick: async () => {
            try {
              await offlineFetch("/api/work-tasks", {
                method: "POST",
                body: {
                  title: deletedTask.title,
                  isTopThree: deletedTask.isTopThree,
                  status: deletedTask.status,
                  scheduledDate: deletedTask.scheduledDate ?? date,
                  focusedMinutes: deletedTask.focusedMinutes,
                },
              });
              if (typeof navigator === "undefined" || navigator.onLine) {
                queryClient.invalidateQueries({
                  queryKey: workTasksQueryKey(date),
                });
              }
            } catch (err) {
              toast.error(
                err instanceof Error ? err.message : "Failed to restore task"
              );
            }
          },
        },
      });
    },
    onError: (error, _task, context) => {
      if (context?.previous) {
        queryClient.setQueryData(workTasksQueryKey(date), context.previous);
      }
      toast.error(error.message || "Could not delete task");
    },
    onSettled: () => {
      if (typeof navigator === "undefined" || navigator.onLine) {
        queryClient.invalidateQueries({ queryKey: workTasksQueryKey(date) });
      }
    },
  });
}
