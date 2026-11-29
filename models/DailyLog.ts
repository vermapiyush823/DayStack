import {
  Schema,
  model,
  models,
  type Document,
  type Model,
  type Types,
} from "mongoose";

export interface IMealEntry {
  name: string;
  calories: number;
  protein: number;
}

export interface IWorkoutSet {
  reps: number;
  weightKg: number;
}

export interface IWorkoutExercise {
  name: string;
  sets: IWorkoutSet[];
}

export interface IWorkoutLog {
  splitName?: string;
  exercises: IWorkoutExercise[];
}

export interface IDailyLog extends Document {
  userId: Types.ObjectId;
  date: string;
  energyRating?: number | null;
  bodyWeightKg: number | null;
  completedHabits: string[];
  meals: IMealEntry[];
  workout?: IWorkoutLog;
  createdAt: Date;
  updatedAt: Date;
}

const MealEntrySchema = new Schema<IMealEntry>(
  {
    name: { type: String, required: true, trim: true },
    calories: { type: Number, required: true, min: 0 },
    protein: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const WorkoutSetSchema = new Schema<IWorkoutSet>(
  {
    reps: { type: Number, required: true, min: 0 },
    weightKg: { type: Number, required: true, min: 0 },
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
    splitName: { type: String, trim: true, default: "" },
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
    meals: {
      type: [MealEntrySchema],
      default: [],
    },
    workout: {
      type: WorkoutLogSchema,
      default: () => ({ splitName: "", exercises: [] }),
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
