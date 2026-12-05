export const WORKOUT_FEELS = ["strong", "normal", "low"] as const;
export type WorkoutFeel = (typeof WORKOUT_FEELS)[number];

export const DEFAULT_ESSENTIALS: string[] = [
  "Creatine",
  "Whey",
  "3L Water",
  "Meals",
  "Sleep",
];

export interface SplitExerciseTemplate {
  name: string;
  lastWeightKg: number | null;
  targetSets: string;
}

export interface WeeklySplitDay {
  dayOfWeek: number; // 0 (Sun) - 6 (Sat)
  splitName: string;
  isRestDay: boolean;
  exercises: SplitExerciseTemplate[];
}

export interface MealStaple {
  name: string;
  note: string;
}

export const DAY_NAMES_SHORT = [
  "Sun",
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
] as const;

export const DAY_NAMES_FULL = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export const DEFAULT_WEEKLY_SPLIT: WeeklySplitDay[] = [
  {
    dayOfWeek: 0,
    splitName: "Rest Day",
    isRestDay: true,
    exercises: [],
  },
  {
    dayOfWeek: 1,
    splitName: "Chest + Triceps",
    isRestDay: false,
    exercises: [
      { name: "Bench Press", lastWeightKg: 60, targetSets: "3x8-10" },
      { name: "Incline DB Press", lastWeightKg: 22.5, targetSets: "3x10" },
      { name: "Cable Fly", lastWeightKg: 15, targetSets: "3x12" },
      { name: "Tricep Pushdown", lastWeightKg: 25, targetSets: "3x12" },
    ],
  },
  {
    dayOfWeek: 2,
    splitName: "Back + Biceps",
    isRestDay: false,
    exercises: [
      { name: "Lat Pulldown", lastWeightKg: 55, targetSets: "3x10" },
      { name: "Seated Cable Row", lastWeightKg: 50, targetSets: "3x10" },
      { name: "Face Pull", lastWeightKg: 20, targetSets: "3x15" },
      { name: "Barbell Curl", lastWeightKg: 25, targetSets: "3x10-12" },
    ],
  },
  {
    dayOfWeek: 3,
    splitName: "Shoulders + Abs",
    isRestDay: false,
    exercises: [
      { name: "Overhead Press", lastWeightKg: 40, targetSets: "3x8-10" },
      { name: "Lateral Raise", lastWeightKg: 10, targetSets: "4x12-15" },
      { name: "Rear Delt Fly", lastWeightKg: 12.5, targetSets: "3x15" },
      { name: "Hanging Leg Raise", lastWeightKg: null, targetSets: "3x12" },
    ],
  },
  {
    dayOfWeek: 4,
    splitName: "Chest + Triceps",
    isRestDay: false,
    exercises: [
      { name: "Incline Bench Press", lastWeightKg: 55, targetSets: "3x8-10" },
      { name: "Flat DB Press", lastWeightKg: 25, targetSets: "3x10" },
      { name: "Dips", lastWeightKg: null, targetSets: "3x10-12" },
      { name: "Overhead Tricep Ext", lastWeightKg: 20, targetSets: "3x12" },
    ],
  },
  {
    dayOfWeek: 5,
    splitName: "Back + Biceps",
    isRestDay: false,
    exercises: [
      { name: "Pull-Ups / Assisted", lastWeightKg: null, targetSets: "3x8-10" },
      { name: "Chest-Supported Row", lastWeightKg: 45, targetSets: "3x10" },
      { name: "Hammer Curl", lastWeightKg: 14, targetSets: "3x12" },
      { name: "Incline DB Curl", lastWeightKg: 10, targetSets: "3x12" },
    ],
  },
  {
    dayOfWeek: 6,
    splitName: "Legs + Abs",
    isRestDay: false,
    exercises: [
      { name: "Squat", lastWeightKg: 80, targetSets: "3x6-8" },
      { name: "Romanian Deadlift", lastWeightKg: 70, targetSets: "3x8-10" },
      { name: "Leg Extension", lastWeightKg: 45, targetSets: "3x12" },
      { name: "Cable Crunch", lastWeightKg: 35, targetSets: "3x15" },
    ],
  },
];

export const DEFAULT_MEAL_STAPLES: MealStaple[] = [
  { name: "Oats + Whey", note: "Breakfast" },
  { name: "Dal + Rice / Roti", note: "Lunch" },
  { name: "Soya Chunks", note: "High protein" },
  { name: "Banana + PB", note: "Pre-workout" },
  { name: "Dahi / Milk", note: "Night snack" },
];

export interface FitnessHeatmapDay {
  level: 0 | 1 | 2 | 3;
  isRestDay: boolean;
  workoutSplit: string | null;
  workoutCompleted: boolean;
  workoutFeel: WorkoutFeel | null;
  essentialsDone: number;
  essentialsTotal: number;
  mealsCount: number;
  mealNames: string[];
  bodyWeightKg: number | null;
}

export interface FitnessLogShape {
  isRestDay?: boolean;
  bodyWeightKg?: number | null;
  completedEssentials?: string[];
  completedHabits?: string[];
  loggedMeals?: Array<{
    name: string;
    calories?: number | null;
    protein?: number | null;
  }>;
  meals?: Array<{
    name: string;
    calories?: number | null;
    protein?: number | null;
  }>;
  workout?: {
    completed?: boolean;
    logged?: boolean;
    splitName?: string;
    feel?: WorkoutFeel | null;
    note?: string;
    completedExercises?: Array<{
      name: string;
      weightKg?: number | null;
      done?: boolean;
    }>;
    exercises?: Array<{
      name: string;
      sets?: Array<{ reps?: number | null; weightKg?: number | null }>;
    }>;
  };
}

export function isWorkoutCompleted(
  workout?: FitnessLogShape["workout"]
): boolean {
  if (!workout) return false;
  return Boolean(workout.completed || workout.logged);
}

/**
 * Computes the 0-3 heatmap intensity and summary fields from a DailyLog document
 * (supporting both new and legacy field shapes).
 *
 * Level 0: Nothing logged
 * Level 1: At least 1 essential / meal / weight or Rest Day logged
 * Level 2: Half+ essentials OR workout logged
 * Level 3: Workout logged + core essentials/meals
 */
export function computeFitnessHeatmapDay(
  doc: FitnessLogShape | null | undefined,
  essentialsTotalInput: number
): FitnessHeatmapDay {
  const essentialsTotal = Math.max(1, essentialsTotalInput || 5);

  if (!doc) {
    return {
      level: 0,
      isRestDay: false,
      workoutSplit: null,
      workoutCompleted: false,
      workoutFeel: null,
      essentialsDone: 0,
      essentialsTotal,
      mealsCount: 0,
      mealNames: [],
      bodyWeightKg: null,
    };
  }

  const essentialsList = Array.isArray(doc.completedEssentials)
    ? doc.completedEssentials
    : Array.isArray(doc.completedHabits)
      ? doc.completedHabits
      : [];
  const mealsList = Array.isArray(doc.loggedMeals)
    ? doc.loggedMeals
    : Array.isArray(doc.meals)
      ? doc.meals
      : [];

  const essentialsDone = essentialsList.length;
  const mealsCount = mealsList.length;
  const mealNames = mealsList.map((m) => m.name);
  const isRestDay = Boolean(doc.isRestDay);
  const bodyWeightKg =
    typeof doc.bodyWeightKg === "number" ? doc.bodyWeightKg : null;
  const workoutCompleted = isWorkoutCompleted(doc.workout);
  const workoutSplit = doc.workout?.splitName?.trim() || null;
  const workoutFeel = doc.workout?.feel ?? null;

  const hasCoreEssentials = essentialsDone >= Math.ceil(essentialsTotal / 2);
  const hasMeals = mealsCount > 0;
  const hasAnyActivity =
    essentialsDone > 0 ||
    hasMeals ||
    bodyWeightKg !== null ||
    isRestDay;

  let level: 0 | 1 | 2 | 3 = 0;
  if (workoutCompleted && (hasCoreEssentials || hasMeals)) {
    level = 3;
  } else if (workoutCompleted || hasCoreEssentials) {
    level = 2;
  } else if (hasAnyActivity) {
    level = 1;
  }

  return {
    level,
    isRestDay,
    workoutSplit,
    workoutCompleted,
    workoutFeel,
    essentialsDone,
    essentialsTotal,
    mealsCount,
    mealNames,
    bodyWeightKg,
  };
}
