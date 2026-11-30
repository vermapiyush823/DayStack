import { z } from "zod";
import { CONTEXT_MODES } from "@/models/User";

export const contextModeSchema = z.enum(CONTEXT_MODES);

export const userPreferencesSchema = z.object({
  contextMode: contextModeSchema.optional(),
  targetWeightKg: z.number().positive().max(500).nullable().optional(),
  dailyCalorieTarget: z.number().int().positive().max(15000).nullable().optional(),
  dailyProteinTarget: z.number().int().positive().max(1000).nullable().optional(),
  defaultTimerMinutes: z.number().int().min(1).max(240).optional(),
  nonNegotiables: z
    .array(z.string().trim().min(1).max(100))
    .max(20)
    .optional(),
  showMacroBars: z.boolean().optional(),
  workoutSplits: z
    .array(z.string().trim().min(1).max(60))
    .max(20)
    .optional(),
});

export const updateUserPreferencesSchema = userPreferencesSchema.refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one preference field must be provided" }
);

export type UserPreferencesInput = z.infer<typeof userPreferencesSchema>;
export type UpdateUserPreferencesInput = z.infer<
  typeof updateUserPreferencesSchema
>;
