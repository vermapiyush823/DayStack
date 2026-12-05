import { z } from "zod";

export const splitExerciseTemplateSchema = z.object({
  name: z.string().trim().min(1, "Exercise name is required").max(100),
  lastWeightKg: z
    .number()
    .min(0)
    .max(1000)
    .nullable()
    .optional()
    .default(null),
  targetSets: z.string().trim().max(40).optional().default("3x10"),
});

export const weeklySplitDaySchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6),
  splitName: z.string().trim().min(1, "Split name is required").max(80),
  isRestDay: z.boolean().default(false),
  exercises: z.array(splitExerciseTemplateSchema).max(30).default([]),
});

export const mealStapleSchema = z.object({
  name: z.string().trim().min(1, "Meal name is required").max(100),
  note: z.string().trim().max(80).optional().default(""),
});

export const userPreferencesSchema = z.object({
  essentials: z
    .array(z.string().trim().min(1).max(60))
    .max(20)
    .optional(),
  weeklySplit: z.array(weeklySplitDaySchema).length(7).optional(),
  mealStaples: z.array(mealStapleSchema).max(30).optional(),
  targetWeightKg: z.number().positive().max(500).nullable().optional(),
});

export const updateUserPreferencesSchema = userPreferencesSchema.refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one preference field must be provided" }
);

export type UserPreferencesInput = z.infer<typeof userPreferencesSchema>;
export type UpdateUserPreferencesInput = z.infer<
  typeof updateUserPreferencesSchema
>;
