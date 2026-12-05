import {
  Schema,
  deleteModel,
  model,
  models,
  type Document,
  type Model,
  type Types,
} from "mongoose";
import { WORKOUT_FEELS, type WorkoutFeel } from "@/lib/fitness-utils";

export { WORKOUT_FEELS, type WorkoutFeel };

export interface ILoggedMeal {
  name: string;
  calories?: number | null;
  protein?: number | null;
}

export interface ICompletedExercise {
  name: string;
  weightKg?: number | null;
  done: boolean;
}

export interface IWorkoutLog {
  completed: boolean;
  splitName: string;
  feel?: WorkoutFeel | null;
  note: string;
  completedExercises: ICompletedExercise[];
}

export interface IDailyLog extends Document {
  userId: Types.ObjectId;
  date: string;
  completedEssentials: string[];
  isRestDay: boolean;
  bodyWeightKg: number | null;
  loggedMeals: ILoggedMeal[];
  workout: IWorkoutLog;
  createdAt: Date;
  updatedAt: Date;
}

const LoggedMealSchema = new Schema<ILoggedMeal>(
  {
    name: { type: String, required: true, trim: true },
    calories: { type: Number, min: 0, default: null },
    protein: { type: Number, min: 0, default: null },
  },
  { _id: false }
);

const CompletedExerciseSchema = new Schema<ICompletedExercise>(
  {
    name: { type: String, required: true, trim: true },
    weightKg: { type: Number, min: 0, default: null },
    done: { type: Boolean, default: false },
  },
  { _id: false }
);

const WorkoutLogSchema = new Schema<IWorkoutLog>(
  {
    completed: { type: Boolean, default: false },
    splitName: { type: String, trim: true, default: "" },
    feel: {
      type: String,
      enum: [...WORKOUT_FEELS, null],
      default: null,
    },
    note: { type: String, trim: true, default: "" },
    completedExercises: { type: [CompletedExerciseSchema], default: [] },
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
    completedEssentials: {
      type: [String],
      default: [],
    },
    isRestDay: {
      type: Boolean,
      default: false,
    },
    bodyWeightKg: {
      type: Number,
      min: 0,
      default: null,
    },
    loggedMeals: {
      type: [LoggedMealSchema],
      default: [],
    },
    workout: {
      type: WorkoutLogSchema,
      default: () => ({
        completed: false,
        splitName: "",
        feel: null,
        note: "",
        completedExercises: [],
      }),
    },
  },
  {
    timestamps: true,
  }
);

DailyLogSchema.index({ userId: 1, date: 1 }, { unique: true });

const existingDailyLog = models.DailyLog as Model<IDailyLog> | undefined;
if (
  existingDailyLog &&
  !existingDailyLog.schema.path("completedEssentials")
) {
  deleteModel("DailyLog");
}

export const DailyLog: Model<IDailyLog> =
  (models.DailyLog as Model<IDailyLog>) ||
  model<IDailyLog>("DailyLog", DailyLogSchema);
