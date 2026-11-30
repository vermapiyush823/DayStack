export const FUEL_CHECKS = ["under", "on_track", "surplus"] as const;
export type FuelCheck = (typeof FUEL_CHECKS)[number];

export const MEAL_TAGS = [
  "high_protein",
  "surplus",
  "light",
  "ate_out",
] as const;
export type MealTag = (typeof MEAL_TAGS)[number];

export const WORKOUT_FEELS = ["strong", "normal", "low"] as const;
export type WorkoutFeel = (typeof WORKOUT_FEELS)[number];

export const DEFAULT_NON_NEGOTIABLES = [
  "Workout",
  "Creatine",
  "Protein Target",
  "3L Water",
] as const;

export const DEFAULT_WORKOUT_SPLITS = [
  "Chest",
  "Back",
  "Shoulders",
  "Arms",
  "Legs",
  "Cardio",
] as const;

export interface FitnessHeatmapDay {
  level: 0 | 1 | 2 | 3;
  isRestDay: boolean;
  workoutSplit: string | null;
  workoutFeel: WorkoutFeel | null;
  habitsDone: number;
  habitsTotal: number;
  mealsCount: number;
  fuelCheck: FuelCheck | null;
  energyRating: number | null;
  bodyWeightKg: number | null;
}

export interface FitnessLogShape {
  isRestDay?: boolean;
  energyRating?: number | null;
  bodyWeightKg?: number | null;
  completedHabits?: string[];
  fuelCheck?: FuelCheck | null;
  meals?: Array<{
    name: string;
    calories?: number | null;
    protein?: number | null;
    tag?: MealTag | null;
  }>;
  workout?: {
    logged?: boolean;
    splitName?: string;
    feel?: WorkoutFeel | null;
    note?: string;
    exercises?: Array<{
      name: string;
      sets: Array<{
        reps?: number | null;
        weightKg?: number | null;
      }>;
    }>;
  };
}

export function isWorkoutLogged(workout?: FitnessLogShape["workout"]): boolean {
  if (!workout) return false;
  return Boolean(
    workout.logged ||
      workout.splitName?.trim() ||
      (workout.exercises && workout.exercises.length > 0)
  );
}

/**
 * Computes the flexible 0-3 heatmap intensity and summary fields from a DailyLog document.
 */
export function computeFitnessHeatmapDay(
  doc: FitnessLogShape | null | undefined,
  habitsTotalInput: number
): FitnessHeatmapDay {
  const habitsTotal = Math.max(1, habitsTotalInput || 4);

  if (!doc) {
    return {
      level: 0,
      isRestDay: false,
      workoutSplit: null,
      workoutFeel: null,
      habitsDone: 0,
      habitsTotal,
      mealsCount: 0,
      fuelCheck: null,
      energyRating: null,
      bodyWeightKg: null,
    };
  }

  const habitsDone = Array.isArray(doc.completedHabits)
    ? doc.completedHabits.length
    : 0;
  const mealsCount = Array.isArray(doc.meals) ? doc.meals.length : 0;
  const isRestDay = Boolean(doc.isRestDay);
  const fuelCheck = doc.fuelCheck ?? null;
  const energyRating =
    typeof doc.energyRating === "number" ? doc.energyRating : null;
  const bodyWeightKg =
    typeof doc.bodyWeightKg === "number" ? doc.bodyWeightKg : null;
  const workoutSplit = doc.workout?.splitName?.trim() || null;
  const workoutFeel = doc.workout?.feel ?? null;

  const hasWorkout = isWorkoutLogged(doc.workout);
  const hasCoreHabits = habitsDone >= Math.ceil(habitsTotal / 2);
  const hasNutrition = mealsCount > 0 || Boolean(fuelCheck);
  const hasAnyActivity =
    habitsDone > 0 ||
    hasNutrition ||
    Boolean(energyRating) ||
    isRestDay ||
    Boolean(bodyWeightKg);

  let level: 0 | 1 | 2 | 3 = 0;
  if (hasWorkout && (hasCoreHabits || hasNutrition)) {
    level = 3;
  } else if (hasWorkout || hasCoreHabits || (isRestDay && hasNutrition)) {
    level = 2;
  } else if (hasAnyActivity) {
    level = 1;
  }

  return {
    level,
    isRestDay,
    workoutSplit,
    workoutFeel,
    habitsDone,
    habitsTotal,
    mealsCount,
    fuelCheck,
    energyRating,
    bodyWeightKg,
  };
}
