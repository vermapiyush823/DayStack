import { Schema, model, models, type Document, type Model } from "mongoose";
import {
  DEFAULT_NON_NEGOTIABLES,
  DEFAULT_WORKOUT_SPLITS,
} from "@/lib/fitness-utils";

export const CONTEXT_MODES = ["normal", "crunch", "travel", "rest"] as const;
export type ContextMode = (typeof CONTEXT_MODES)[number];

export interface IUserPreferences {
  contextMode: ContextMode;
  targetWeightKg?: number | null;
  dailyCalorieTarget?: number | null;
  dailyProteinTarget?: number | null;
  defaultTimerMinutes: number;
  nonNegotiables: string[];
  showMacroBars: boolean;
  workoutSplits: string[];
}

export interface IUser extends Document {
  email: string;
  name?: string;
  image?: string;
  preferences: IUserPreferences;
  createdAt: Date;
  updatedAt: Date;
}

const UserPreferencesSchema = new Schema<IUserPreferences>(
  {
    contextMode: {
      type: String,
      enum: CONTEXT_MODES,
      default: "normal",
    },
    targetWeightKg: {
      type: Number,
      default: null,
    },
    dailyCalorieTarget: {
      type: Number,
      default: null,
    },
    dailyProteinTarget: {
      type: Number,
      default: null,
    },
    defaultTimerMinutes: {
      type: Number,
      default: 50,
    },
    nonNegotiables: {
      type: [String],
      default: [...DEFAULT_NON_NEGOTIABLES],
    },
    showMacroBars: {
      type: Boolean,
      default: true,
    },
    workoutSplits: {
      type: [String],
      default: [...DEFAULT_WORKOUT_SPLITS],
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
        contextMode: "normal",
        defaultTimerMinutes: 50,
        nonNegotiables: [...DEFAULT_NON_NEGOTIABLES],
        showMacroBars: true,
        workoutSplits: [...DEFAULT_WORKOUT_SPLITS],
      }),
    },
  },
  {
    timestamps: true,
  }
);

export const User: Model<IUser> =
  (models.User as Model<IUser>) || model<IUser>("User", UserSchema);
