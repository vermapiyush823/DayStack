import { z } from "zod";
import { STUDY_ITEM_TYPES } from "@/lib/study-utils";
import { dateStringSchema } from "./work-task";

export const studyItemTypeSchema = z.enum(STUDY_ITEM_TYPES);

export const createStudyItemSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  trackId: z.string().trim().nullable().optional(),
  type: studyItemTypeSchema.default("concept"),
  notes: z.string().max(20000).optional().default(""),
  link: z.string().trim().max(1000).optional().default(""),
  pinnedToToday: z.boolean().optional().default(false),
  done: z.boolean().optional().default(false),
  completedDate: dateStringSchema.nullable().optional(),
  localDate: dateStringSchema.optional(),
});

export const bulkCreateStudyItemsSchema = z.object({
  rawText: z.string().trim().min(1, "Paste at least one study item"),
  trackId: z.string().trim().nullable().optional(),
  type: studyItemTypeSchema.default("concept"),
  pinnedToToday: z.boolean().default(false),
  localDate: dateStringSchema.optional(),
});

export const updateStudyItemSchema = z
  .object({
    title: z.string().trim().min(1, "Title cannot be empty").max(200).optional(),
    trackId: z.string().trim().nullable().optional(),
    type: studyItemTypeSchema.optional(),
    notes: z.string().max(20000).nullable().optional(),
    link: z.string().trim().max(1000).nullable().optional(),
    pinnedToToday: z.boolean().optional(),
    done: z.boolean().optional(),
    completedDate: dateStringSchema.nullable().optional(),
    localDate: dateStringSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export type CreateStudyItemInput = z.infer<typeof createStudyItemSchema>;
export type BulkCreateStudyItemsInput = z.infer<
  typeof bulkCreateStudyItemsSchema
>;
export type UpdateStudyItemInput = z.infer<typeof updateStudyItemSchema>;
