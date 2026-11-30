import {
  Schema,
  model,
  models,
  type Document,
  type Model,
  type Types,
} from "mongoose";
import {
  FUEL_CHECKS,
  MEAL_TAGS,
  WORKOUT_FEELS,
  type FuelCheck,
  type MealTag,
  type WorkoutFeel,
} from "@/lib/fitness-utils";

export {
  FUEL_CHECKS,
  MEAL_TAGS,
  WORKOUT_FEELS,
  type FuelCheck,
  type MealTag,
  type WorkoutFeel,
};

export interface IMealEntry {
  name: string;
  calories?: number | null;
  protein?: number | null;
  tag?: MealTag | null;
}

export interface IWorkoutSet {
  reps?: number | null;
  weightKg?: number | null;
}

export interface IWorkoutExercise {
  name: string;
  sets: IWorkoutSet[];
}

export interface IWorkoutLog {
  logged: boolean;
  splitName?: string;
  feel?: WorkoutFeel | null;
  note?: string;
  exercises: IWorkoutExercise[];
}

export interface IDailyLog extends Document {
  userId: Types.ObjectId;
  date: string;
  isRestDay: boolean;
  energyRating?: number | null;
  bodyWeightKg: number | null;
  completedHabits: string[];
  fuelCheck?: FuelCheck | null;
  meals: IMealEntry[];
  workout?: IWorkoutLog;
  createdAt: Date;
  updatedAt: Date;
}

const MealEntrySchema = new Schema<IMealEntry>(
  {
    name: { type: String, required: true, trim: true },
    calories: { type: Number, min: 0, default: null },
    protein: { type: Number, min: 0, default: null },
    tag: {
      type: String,
      enum: [...MEAL_TAGS, null],
      default: null,
    },
  },
  { _id: false }
);

const WorkoutSetSchema = new Schema<IWorkoutSet>(
  {
    reps: { type: Number, min: 0, default: null },
    weightKg: { type: Number, min: 0, default: null },
  },
  { _id: false }
);

const WorkoutExerciseSchema = new Schema<IWorkoutExercise>(
  {
    name: { type: String, required: true, trim: true },
    sets: { type: [WorkoutSetSchema], default: [] },
  },
  { _id: false }
);

const WorkoutLogSchema = new Schema<IWorkoutLog>(
  {
    logged: { type: Boolean, default: false },
    splitName: { type: String, trim: true, default: "" },
    feel: {
      type: String,
      enum: [...WORKOUT_FEELS, null],
      default: null,
    },
    note: { type: String, trim: true, default: "" },
    exercises: { type: [WorkoutExerciseSchema], default: [] },
  },
  { _id: false }
);

const DailyLogSchema = new Schema<IDailyLog>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    isRestDay: {
      type: Boolean,
      default: false,
    },
    energyRating: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },
    bodyWeightKg: {
      type: Number,
      min: 0,
      default: null,
    },
    completedHabits: {
      type: [String],
      default: [],
    },
    fuelCheck: {
      type: String,
      enum: [...FUEL_CHECKS, null],
      default: null,
    },
    meals: {
      type: [MealEntrySchema],
      default: [],
    },
    workout: {
      type: WorkoutLogSchema,
      default: () => ({
        logged: false,
        splitName: "",
        feel: null,
        note: "",
        exercises: [],
      }),
    },
  },
  {
    timestamps: true,
  }
);

DailyLogSchema.index({ userId: 1, date: 1 }, { unique: true });

export const DailyLog: Model<IDailyLog> =
  (models.DailyLog as Model<IDailyLog>) ||
  model<IDailyLog>("DailyLog", DailyLogSchema);
