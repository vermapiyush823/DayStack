import { z } from "zod";
import { dateStringSchema } from "./work-task";

export const mealEntrySchema = z.object({
  name: z.string().trim().min(1, "Meal name is required").max(120),
  calories: z.number().min(0).max(10000),
  protein: z.number().min(0).max(1000),
});

export const workoutSetSchema = z.object({
  reps: z.number().int().min(0).max(1000),
  weightKg: z.number().min(0).max(2000),
});

export const workoutExerciseSchema = z.object({
  name: z.string().trim().min(1, "Exercise name is required").max(120),
  sets: z.array(workoutSetSchema).default([]),
});

export const workoutLogSchema = z.object({
  splitName: z.string().trim().max(100).optional().default(""),
  exercises: z.array(workoutExerciseSchema).default([]),
});

export const upsertDailyLogSchema = z.object({
  date: dateStringSchema,
  energyRating: z.number().int().min(1).max(5).nullable().optional(),
  bodyWeightKg: z.number().positive().max(500).nullable().optional(),
  completedHabits: z.array(z.string().trim().min(1).max(100)).optional(),
  meals: z.array(mealEntrySchema).optional(),
  workout: workoutLogSchema.optional(),
});

export const updateDailyLogSchema = upsertDailyLogSchema
  .omit({ date: true })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export type MealEntryInput = z.infer<typeof mealEntrySchema>;
export type WorkoutLogInput = z.infer<typeof workoutLogSchema>;
export type UpsertDailyLogInput = z.infer<typeof upsertDailyLogSchema>;
export type UpdateDailyLogInput = z.infer<typeof updateDailyLogSchema>;
