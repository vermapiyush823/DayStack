import {
  Schema,
  model,
  models,
  type Document,
  type Model,
  type Types,
} from "mongoose";
import { MEAL_TAGS, type MealTag } from "@/lib/fitness-utils";

export interface IMealPreset extends Document {
  userId: Types.ObjectId;
  name: string;
  calories?: number | null;
  protein?: number | null;
  tag?: MealTag | null;
  createdAt: Date;
  updatedAt: Date;
}

const MealPresetSchema = new Schema<IMealPreset>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    calories: {
      type: Number,
      min: 0,
      default: null,
    },
    protein: {
      type: Number,
      min: 0,
      default: null,
    },
    tag: {
      type: String,
      enum: [...MEAL_TAGS, null],
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export const MealPreset: Model<IMealPreset> =
  (models.MealPreset as Model<IMealPreset>) ||
  model<IMealPreset>("MealPreset", MealPresetSchema);
