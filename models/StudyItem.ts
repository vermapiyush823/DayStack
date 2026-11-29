import {
  Schema,
  model,
  models,
  type Document,
  type Model,
  type Types,
} from "mongoose";

export const STUDY_CONFIDENCES = [
  "hard",
  "medium",
  "easy",
  "mastered",
] as const;
export type StudyConfidence = (typeof STUDY_CONFIDENCES)[number];

export interface IStudyReviewEntry {
  date: Date;
  confidence: StudyConfidence;
}

export interface IStudyItem extends Document {
  userId: Types.ObjectId;
  title: string;
  category: string;
  resourceUrl?: string;
  notes?: string;
  confidence: StudyConfidence;
  nextReviewDate?: string;
  reviewHistory: IStudyReviewEntry[];
  createdAt: Date;
  updatedAt: Date;
}

const StudyReviewEntrySchema = new Schema<IStudyReviewEntry>(
  {
    date: {
      type: Date,
      required: true,
    },
    confidence: {
      type: String,
      enum: STUDY_CONFIDENCES,
      required: true,
    },
  },
  { _id: false }
);

const StudyItemSchema = new Schema<IStudyItem>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      default: "General",
      trim: true,
    },
    resourceUrl: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
    },
    confidence: {
      type: String,
      enum: STUDY_CONFIDENCES,
      default: "hard",
    },
    nextReviewDate: {
      type: String,
      index: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    reviewHistory: {
      type: [StudyReviewEntrySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

StudyItemSchema.index({ userId: 1, nextReviewDate: 1 });

export const StudyItem: Model<IStudyItem> =
  (models.StudyItem as Model<IStudyItem>) ||
  model<IStudyItem>("StudyItem", StudyItemSchema);
