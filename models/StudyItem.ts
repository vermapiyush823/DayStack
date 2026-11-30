import {
  Schema,
  model,
  models,
  type Document,
  type Model,
  type Types,
} from "mongoose";
import {
  STUDY_CONFIDENCES,
  STUDY_ITEM_STATUSES,
  STUDY_ITEM_TYPES,
  type StudyConfidence,
  type StudyItemStatus,
  type StudyItemType,
} from "@/lib/study-utils";

export {
  STUDY_CONFIDENCES,
  STUDY_ITEM_TYPES,
  STUDY_ITEM_STATUSES,
  type StudyConfidence,
  type StudyItemType,
  type StudyItemStatus,
};

export interface IStudyLink {
  title: string;
  url: string;
}

export interface IStudyReviewEntry {
  date: Date;
  dateStr?: string;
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
  trackId: Types.ObjectId | null;
  type: StudyItemType;
  status: StudyItemStatus;
  scheduledDate: string | null;
  completedDate: string | null;
  spacedRepetition: boolean;
  recallPrompt: string;
  links: IStudyLink[];
  focusedMinutes: number;
  reviewHistory: IStudyReviewEntry[];
  createdAt: Date;
  updatedAt: Date;
}

const StudyLinkSchema = new Schema<IStudyLink>(
  {
    title: {
      type: String,
      default: "",
      trim: true,
    },
    url: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { _id: false }
);

const StudyReviewEntrySchema = new Schema<IStudyReviewEntry>(
  {
    date: {
      type: Date,
      required: true,
    },
    dateStr: {
      type: String,
      match: /^\d{4}-\d{2}-\d{2}$/,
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
    trackId: {
      type: Schema.Types.ObjectId,
      ref: "StudyTrack",
      default: null,
      index: true,
    },
    type: {
      type: String,
      enum: STUDY_ITEM_TYPES,
      default: "concept",
    },
    status: {
      type: String,
      enum: STUDY_ITEM_STATUSES,
      default: "backlog",
      index: true,
    },
    scheduledDate: {
      type: String,
      default: null,
    },
    completedDate: {
      type: String,
      default: null,
      index: true,
    },
    spacedRepetition: {
      type: Boolean,
      default: false,
    },
    recallPrompt: {
      type: String,
      default: "",
    },
    links: {
      type: [StudyLinkSchema],
      default: [],
    },
    focusedMinutes: {
      type: Number,
      default: 0,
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
StudyItemSchema.index({ userId: 1, status: 1 });
StudyItemSchema.index({ userId: 1, completedDate: 1 });

export const StudyItem: Model<IStudyItem> =
  (models.StudyItem as Model<IStudyItem>) ||
  model<IStudyItem>("StudyItem", StudyItemSchema);
