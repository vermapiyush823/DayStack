import { z } from "zod";
import {
  STUDY_CONFIDENCES,
  STUDY_ITEM_STATUSES,
  STUDY_ITEM_TYPES,
} from "@/lib/study-utils";
import { dateStringSchema } from "./work-task";

export const studyConfidenceSchema = z.enum(STUDY_CONFIDENCES);
export const studyItemTypeSchema = z.enum(STUDY_ITEM_TYPES);
export const studyItemStatusSchema = z.enum(STUDY_ITEM_STATUSES);

export const studyLinkSchema = z.object({
  title: z.string().trim().max(120).default(""),
  url: z.string().trim().url("Must be a valid URL"),
});

export const studyReviewEntrySchema = z.object({
  date: z.coerce.date(),
  dateStr: dateStringSchema.optional(),
  confidence: studyConfidenceSchema,
});

export const createStudyItemSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  category: z.string().trim().min(1).max(80).default("General"),
  resourceUrl: z
    .string()
    .trim()
    .url("Must be a valid URL")
    .or(z.literal(""))
    .optional(),
  notes: z.string().max(20000).optional(),
  confidence: studyConfidenceSchema.default("hard"),
  nextReviewDate: dateStringSchema.nullable().optional(),
  trackId: z.string().trim().nullable().optional(),
  type: studyItemTypeSchema.default("concept"),
  status: studyItemStatusSchema.default("backlog"),
  scheduledDate: dateStringSchema.nullable().optional(),
  completedDate: dateStringSchema.nullable().optional(),
  spacedRepetition: z.boolean().default(false),
  recallPrompt: z.string().max(2000).default(""),
  links: z.array(studyLinkSchema).max(20).default([]),
  focusedMinutes: z.number().int().min(0).max(10000).default(0),
  localDate: dateStringSchema.optional(),
});

export const bulkCreateStudyItemsSchema = z.object({
  rawText: z.string().trim().min(1, "Paste at least one study item"),
  trackId: z.string().trim().nullable().optional(),
  type: studyItemTypeSchema.default("concept"),
  addToToday: z.boolean().default(false),
  localDate: dateStringSchema,
  spacedRepetition: z.boolean().default(false),
});

export const updateStudyItemSchema = z
  .object({
    title: z.string().trim().min(1, "Title cannot be empty").max(200).optional(),
    category: z.string().trim().min(1).max(80).optional(),
    resourceUrl: z
      .string()
      .trim()
      .url("Must be a valid URL")
      .or(z.literal(""))
      .nullable()
      .optional(),
    notes: z.string().max(20000).nullable().optional(),
    confidence: studyConfidenceSchema.optional(),
    nextReviewDate: dateStringSchema.nullable().optional(),
    trackId: z.string().trim().nullable().optional(),
    type: studyItemTypeSchema.optional(),
    status: studyItemStatusSchema.optional(),
    scheduledDate: dateStringSchema.nullable().optional(),
    completedDate: dateStringSchema.nullable().optional(),
    spacedRepetition: z.boolean().optional(),
    recallPrompt: z.string().max(2000).nullable().optional(),
    links: z.array(studyLinkSchema).max(20).optional(),
    focusedMinutes: z.number().int().min(0).max(10000).optional(),
    incrementFocusedMinutes: z.number().int().min(1).max(240).optional(),
    localDate: dateStringSchema.optional(),
    reviewHistory: z.array(studyReviewEntrySchema).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export const reviewStudyItemSchema = z.object({
  confidence: studyConfidenceSchema,
  localDate: dateStringSchema.optional(),
});

export type CreateStudyItemInput = z.infer<typeof createStudyItemSchema>;
export type BulkCreateStudyItemsInput = z.infer<
  typeof bulkCreateStudyItemsSchema
>;
export type UpdateStudyItemInput = z.infer<typeof updateStudyItemSchema>;
export type ReviewStudyItemInput = z.infer<typeof reviewStudyItemSchema>;
