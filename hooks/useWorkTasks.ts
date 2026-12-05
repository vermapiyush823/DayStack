"use client";

import { format } from "date-fns";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { fetchJson } from "@/lib/fetch-json";
import { offlineFetch } from "@/lib/offline-fetch";
import type {
  CreateWorkTaskInput,
  UpdateWorkTaskInput,
} from "@/lib/validations/work-task";
import type { WorkTaskBucket } from "@/lib/work-utils";

export interface WorkTaskDTO {
  _id: string;
  userId: string;
  title: string;
  notes: string;
  link: string;
  bucket: WorkTaskBucket;
  done: boolean;
  completedDate: string | null;
  scheduledDate: string | null;
  pinnedToToday: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WorkTasksResponse {
  tasks: WorkTaskDTO[];
}

export const WORK_TASKS_QUERY_KEY = ["work-tasks"] as const;

function getLocalToday(): string {
  return format(new Date(), "yyyy-MM-dd");
}

export function useWorkTasks() {
  return useQuery({
    queryKey: WORK_TASKS_QUERY_KEY,
    queryFn: () => fetchJson<WorkTasksResponse>("/api/work-tasks"),
  });
}

export function useCreateWorkTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: Partial<CreateWorkTaskInput> & { title: string }) => {
      const localDate = input.localDate ?? getLocalToday();
      return offlineFetch<{ task: WorkTaskDTO }>("/api/work-tasks", {
        method: "POST",
        body: {
          ...input,
          localDate,
        },
      });
    },
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: WORK_TASKS_QUERY_KEY });
      const previous =
        queryClient.getQueryData<WorkTasksResponse>(WORK_TASKS_QUERY_KEY);

      if (previous) {
        const nowIso = new Date().toISOString();
        const localDate = input.localDate ?? getLocalToday();
        const bucket = input.bucket ?? "today";
        const done = Boolean(input.done);

        const optimisticTask: WorkTaskDTO = {
          _id: `temp-${Date.now()}`,
          userId: "optimistic",
          title: input.title,
          notes: input.notes ?? "",
          link: input.link ?? "",
          bucket,
          done,
          completedDate: done ? (input.completedDate ?? localDate) : null,
          scheduledDate:
            input.scheduledDate ?? (bucket === "today" ? localDate : null),
          pinnedToToday: Boolean(input.pinnedToToday),
          createdAt: nowIso,
          updatedAt: nowIso,
        };

        queryClient.setQueryData<WorkTasksResponse>(WORK_TASKS_QUERY_KEY, {
          tasks: [optimisticTask, ...previous.tasks],
        });
      }

      return { previous };
    },
    onError: (error, _input, context) => {
      if (context?.previous) {
        queryClient.setQueryData(WORK_TASKS_QUERY_KEY, context.previous);
      }
      toast.error(error.message || "Could not create task");
    },
    onSettled: () => {
      if (typeof navigator === "undefined" || navigator.onLine) {
        queryClient.invalidateQueries({ queryKey: WORK_TASKS_QUERY_KEY });
      }
    },
  });
}

export function useUpdateWorkTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: UpdateWorkTaskInput;
    }) => {
      const localDate = data.localDate ?? getLocalToday();
      return offlineFetch<{ task: WorkTaskDTO }>(`/api/work-tasks/${id}`, {
        method: "PATCH",
        body: { ...data, localDate },
      });
    },
    onMutate: async ({ id, data }) => {
      await queryClient.cancelQueries({ queryKey: WORK_TASKS_QUERY_KEY });
      const previous =
        queryClient.getQueryData<WorkTasksResponse>(WORK_TASKS_QUERY_KEY);

      if (previous) {
        const localDate = data.localDate ?? getLocalToday();
        queryClient.setQueryData<WorkTasksResponse>(WORK_TASKS_QUERY_KEY, {
          tasks: previous.tasks.map((task) => {
            if (task._id !== id) return task;
            const nextDone = data.done ?? task.done;
            const nextCompletedDate =
              data.done === true
                ? (data.completedDate ?? localDate)
                : data.done === false
                  ? null
                  : task.completedDate;
            return {
              ...task,
              ...data,
              done: nextDone,
              completedDate: nextCompletedDate,
              updatedAt: new Date().toISOString(),
            };
          }),
        });
      }

      return { previous };
    },
    onError: (error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(WORK_TASKS_QUERY_KEY, context.previous);
      }
      toast.error(error.message || "Could not update task");
    },
    onSettled: () => {
      if (typeof navigator === "undefined" || navigator.onLine) {
        queryClient.invalidateQueries({ queryKey: WORK_TASKS_QUERY_KEY });
      }
    },
  });
}

export function useDeleteWorkTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (task: WorkTaskDTO) =>
      offlineFetch<{ deleted: boolean }>(`/api/work-tasks/${task._id}`, {
        method: "DELETE",
      }),
    onMutate: async (task) => {
      await queryClient.cancelQueries({ queryKey: WORK_TASKS_QUERY_KEY });
      const previous =
        queryClient.getQueryData<WorkTasksResponse>(WORK_TASKS_QUERY_KEY);

      if (previous) {
        queryClient.setQueryData<WorkTasksResponse>(WORK_TASKS_QUERY_KEY, {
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
                  notes: deletedTask.notes,
                  link: deletedTask.link,
                  bucket: deletedTask.bucket,
                  done: deletedTask.done,
                  completedDate: deletedTask.completedDate,
                  scheduledDate: deletedTask.scheduledDate,
                  pinnedToToday: deletedTask.pinnedToToday,
                  localDate: getLocalToday(),
                },
              });
              if (typeof navigator === "undefined" || navigator.onLine) {
                queryClient.invalidateQueries({
                  queryKey: WORK_TASKS_QUERY_KEY,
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
        queryClient.setQueryData(WORK_TASKS_QUERY_KEY, context.previous);
      }
      toast.error(error.message || "Could not delete task");
    },
    onSettled: () => {
      if (typeof navigator === "undefined" || navigator.onLine) {
        queryClient.invalidateQueries({ queryKey: WORK_TASKS_QUERY_KEY });
      }
    },
  });
}
