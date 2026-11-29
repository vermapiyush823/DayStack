import { z } from "zod";
import { WORK_TASK_STATUSES } from "@/models/WorkTask";

export const dateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format");

export const workTaskStatusSchema = z.enum(WORK_TASK_STATUSES);

export const createWorkTaskSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  isTopThree: z.boolean().default(false),
  status: workTaskStatusSchema.default("todo"),
  scheduledDate: dateStringSchema.optional(),
  focusedMinutes: z.number().int().min(0).max(1440).default(0),
});

export const updateWorkTaskSchema = z
  .object({
    title: z.string().trim().min(1, "Title cannot be empty").max(200).optional(),
    isTopThree: z.boolean().optional(),
    status: workTaskStatusSchema.optional(),
    scheduledDate: dateStringSchema.nullable().optional(),
    focusedMinutes: z.number().int().min(0).max(1440).optional(),
    incrementFocusedMinutes: z.number().int().min(1).max(240).optional(),
    completedAt: z.coerce.date().nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export type CreateWorkTaskInput = z.infer<typeof createWorkTaskSchema>;
export type UpdateWorkTaskInput = z.infer<typeof updateWorkTaskSchema>;
