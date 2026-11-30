import { z } from "zod";
import { FUEL_CHECKS, MEAL_TAGS, WORKOUT_FEELS } from "@/lib/fitness-utils";
import { dateStringSchema } from "./work-task";

export const fuelCheckSchema = z.enum(FUEL_CHECKS);
export const mealTagSchema = z.enum(MEAL_TAGS);
export const workoutFeelSchema = z.enum(WORKOUT_FEELS);

function optionalNonNegativeNumber(max: number, integer = false) {
  return z.preprocess(
    (val) => {
      if (val === "" || val === undefined || val === null) return null;
      const num = Number(val);
      return Number.isNaN(num) ? null : num;
    },
    (integer
      ? z.number().int().min(0).max(max)
      : z.number().min(0).max(max)
    ).nullable()
  );
}

export const mealEntrySchema = z.object({
  name: z.string().trim().min(1, "Meal name is required").max(120),
  calories: optionalNonNegativeNumber(10000).default(null),
  protein: optionalNonNegativeNumber(1000).default(null),
  tag: mealTagSchema.nullable().optional().default(null),
});

export const workoutSetSchema = z.object({
  reps: optionalNonNegativeNumber(1000, true).default(null),
  weightKg: optionalNonNegativeNumber(2000).default(null),
});

export const workoutExerciseSchema = z.object({
  name: z.string().trim().min(1, "Exercise name is required").max(120),
  sets: z.array(workoutSetSchema).default([]),
});

export const workoutLogSchema = z.object({
  logged: z.boolean().optional().default(false),
  splitName: z.string().trim().max(100).optional().default(""),
  feel: workoutFeelSchema.nullable().optional().default(null),
  note: z.string().trim().max(500).optional().default(""),
  exercises: z.array(workoutExerciseSchema).default([]),
});

export const upsertDailyLogSchema = z.object({
  date: dateStringSchema,
  isRestDay: z.boolean().optional(),
  energyRating: z.number().int().min(1).max(5).nullable().optional(),
  bodyWeightKg: z.number().positive().max(500).nullable().optional(),
  completedHabits: z.array(z.string().trim().min(1).max(100)).optional(),
  fuelCheck: fuelCheckSchema.nullable().optional(),
  meals: z.array(mealEntrySchema).optional(),
  workout: workoutLogSchema.optional(),
});

export const updateDailyLogSchema = upsertDailyLogSchema
  .omit({ date: true })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export type MealEntryInput = z.infer<typeof mealEntrySchema>;
export type WorkoutSetInput = z.infer<typeof workoutSetSchema>;
export type WorkoutExerciseInput = z.infer<typeof workoutExerciseSchema>;
export type WorkoutLogInput = z.infer<typeof workoutLogSchema>;
export type UpsertDailyLogInput = z.infer<typeof upsertDailyLogSchema>;
export type UpdateDailyLogInput = z.infer<typeof updateDailyLogSchema>;
