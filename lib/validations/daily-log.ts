import { z } from "zod";
import { WORKOUT_FEELS } from "@/lib/fitness-utils";
import { dateStringSchema } from "./work-task";

export const workoutFeelSchema = z.enum(WORKOUT_FEELS);

function optionalNonNegativeNumber(max: number) {
  return z.preprocess(
    (val) => {
      if (val === "" || val === undefined || val === null) return null;
      const num = Number(val);
      return Number.isNaN(num) ? null : num;
    },
    z.number().min(0).max(max).nullable()
  );
}

export const loggedMealSchema = z.object({
  name: z.string().trim().min(1, "Meal name is required").max(120),
  calories: optionalNonNegativeNumber(10000).default(null),
  protein: optionalNonNegativeNumber(1000).default(null),
});

export const completedExerciseSchema = z.object({
  name: z.string().trim().min(1, "Exercise name is required").max(120),
  weightKg: optionalNonNegativeNumber(2000).default(null),
  done: z.boolean().default(false),
});

export const workoutLogSchema = z.object({
  completed: z.boolean().optional().default(false),
  splitName: z.string().trim().max(100).optional().default(""),
  feel: workoutFeelSchema.nullable().optional().default(null),
  note: z.string().trim().max(500).optional().default(""),
  completedExercises: z.array(completedExerciseSchema).default([]),
});

export const upsertDailyLogSchema = z.object({
  date: dateStringSchema,
  completedEssentials: z.array(z.string().trim().min(1).max(100)).optional(),
  isRestDay: z.boolean().optional(),
  bodyWeightKg: z.number().positive().max(500).nullable().optional(),
  loggedMeals: z.array(loggedMealSchema).optional(),
  workout: workoutLogSchema.optional(),
});

export const updateDailyLogSchema = upsertDailyLogSchema
  .omit({ date: true })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export type LoggedMealInput = z.infer<typeof loggedMealSchema>;
export type CompletedExerciseInput = z.infer<typeof completedExerciseSchema>;
export type WorkoutLogInput = z.infer<typeof workoutLogSchema>;
export type UpsertDailyLogInput = z.infer<typeof upsertDailyLogSchema>;
export type UpdateDailyLogInput = z.infer<typeof updateDailyLogSchema>;
