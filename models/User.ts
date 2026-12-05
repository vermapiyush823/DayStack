import {
  Schema,
  deleteModel,
  model,
  models,
  type Document,
  type Model,
} from "mongoose";
import {
  DEFAULT_ESSENTIALS,
  DEFAULT_MEAL_STAPLES,
  DEFAULT_WEEKLY_SPLIT,
  type MealStaple,
  type SplitExerciseTemplate,
  type WeeklySplitDay,
} from "@/lib/fitness-utils";

export interface IUserPreferences {
  essentials: string[];
  weeklySplit: WeeklySplitDay[];
  mealStaples: MealStaple[];
  targetWeightKg?: number | null;
}

export interface IUser extends Document {
  email: string;
  name?: string;
  image?: string;
  preferences: IUserPreferences;
  createdAt: Date;
  updatedAt: Date;
}

const SplitExerciseTemplateSchema = new Schema<SplitExerciseTemplate>(
  {
    name: { type: String, required: true, trim: true },
    lastWeightKg: { type: Number, default: null },
    targetSets: { type: String, default: "3x10", trim: true },
  },
  { _id: false }
);

const WeeklySplitDaySchema = new Schema<WeeklySplitDay>(
  {
    dayOfWeek: { type: Number, required: true, min: 0, max: 6 },
    splitName: { type: String, required: true, trim: true },
    isRestDay: { type: Boolean, default: false },
    exercises: { type: [SplitExerciseTemplateSchema], default: [] },
  },
  { _id: false }
);

const MealStapleSchema = new Schema<MealStaple>(
  {
    name: { type: String, required: true, trim: true },
    note: { type: String, default: "", trim: true },
  },
  { _id: false }
);

const UserPreferencesSchema = new Schema<IUserPreferences>(
  {
    essentials: {
      type: [String],
      default: () => [...DEFAULT_ESSENTIALS],
    },
    weeklySplit: {
      type: [WeeklySplitDaySchema],
      default: () =>
        DEFAULT_WEEKLY_SPLIT.map((day) => ({
          ...day,
          exercises: day.exercises.map((ex) => ({ ...ex })),
        })),
    },
    mealStaples: {
      type: [MealStapleSchema],
      default: () => DEFAULT_MEAL_STAPLES.map((m) => ({ ...m })),
    },
    targetWeightKg: {
      type: Number,
      default: null,
    },
  },
  { _id: false }
);

const UserSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    name: {
      type: String,
      trim: true,
    },
    image: {
      type: String,
    },
    preferences: {
      type: UserPreferencesSchema,
      default: () => ({
        essentials: [...DEFAULT_ESSENTIALS],
        weeklySplit: DEFAULT_WEEKLY_SPLIT.map((day) => ({
          ...day,
          exercises: day.exercises.map((ex) => ({ ...ex })),
        })),
        mealStaples: DEFAULT_MEAL_STAPLES.map((m) => ({ ...m })),
        targetWeightKg: null,
      }),
    },
  },
  {
    timestamps: true,
  }
);

const existingUser = models.User as Model<IUser> | undefined;
if (existingUser && !existingUser.schema.path("preferences.weeklySplit")) {
  deleteModel("User");
}

export const User: Model<IUser> =
  (models.User as Model<IUser>) || model<IUser>("User", UserSchema);
