import {
  Schema,
  model,
  models,
  type Document,
  type Model,
  type Types,
} from "mongoose";

export interface IMealPreset extends Document {
  userId: Types.ObjectId;
  name: string;
  calories: number;
  protein: number;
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
      required: true,
      min: 0,
    },
    protein: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

export const MealPreset: Model<IMealPreset> =
  (models.MealPreset as Model<IMealPreset>) ||
  model<IMealPreset>("MealPreset", MealPresetSchema);
