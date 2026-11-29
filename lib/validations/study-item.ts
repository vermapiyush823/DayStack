import { z } from "zod";
import { STUDY_CONFIDENCES } from "@/models/StudyItem";
import { dateStringSchema } from "./work-task";

export const studyConfidenceSchema = z.enum(STUDY_CONFIDENCES);

export const studyReviewEntrySchema = z.object({
  date: z.coerce.date(),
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
  notes: z.string().max(10000).optional(),
  confidence: studyConfidenceSchema.default("hard"),
  nextReviewDate: dateStringSchema.optional(),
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
    notes: z.string().max(10000).nullable().optional(),
    confidence: studyConfidenceSchema.optional(),
    nextReviewDate: dateStringSchema.nullable().optional(),
    reviewHistory: z.array(studyReviewEntrySchema).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export type CreateStudyItemInput = z.infer<typeof createStudyItemSchema>;
export type UpdateStudyItemInput = z.infer<typeof updateStudyItemSchema>;
