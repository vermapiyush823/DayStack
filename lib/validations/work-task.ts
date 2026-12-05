import { z } from "zod";
import { WORK_TASK_BUCKETS } from "@/lib/work-utils";

export const dateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format");

export const workTaskBucketSchema = z.enum(WORK_TASK_BUCKETS);

export const createWorkTaskSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  notes: z.string().max(10000).optional().default(""),
  link: z.string().trim().max(1000).optional().default(""),
  bucket: workTaskBucketSchema.optional().default("today"),
  done: z.boolean().optional().default(false),
  completedDate: dateStringSchema.nullable().optional(),
  scheduledDate: dateStringSchema.nullable().optional(),
  pinnedToToday: z.boolean().optional().default(false),
  localDate: dateStringSchema.optional(),
});

export const updateWorkTaskSchema = z
  .object({
    title: z.string().trim().min(1, "Title cannot be empty").max(200).optional(),
    notes: z.string().max(10000).optional(),
    link: z.string().trim().max(1000).optional(),
    bucket: workTaskBucketSchema.optional(),
    done: z.boolean().optional(),
    completedDate: dateStringSchema.nullable().optional(),
    scheduledDate: dateStringSchema.nullable().optional(),
    pinnedToToday: z.boolean().optional(),
    localDate: dateStringSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export type CreateWorkTaskInput = z.infer<typeof createWorkTaskSchema>;
export type UpdateWorkTaskInput = z.infer<typeof updateWorkTaskSchema>;
