import {
  Schema,
  deleteModel,
  model,
  models,
  type Document,
  type Model,
  type Types,
} from "mongoose";
import { STUDY_ITEM_TYPES, type StudyItemType } from "@/lib/study-utils";

export { STUDY_ITEM_TYPES, type StudyItemType };

export interface IStudyItem extends Document {
  userId: Types.ObjectId;
  trackId: Types.ObjectId | null;
  title: string;
  type: StudyItemType;
  notes: string;
  link: string;
  pinnedToToday: boolean;
  done: boolean;
  completedDate: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const StudyItemSchema = new Schema<IStudyItem>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    trackId: {
      type: Schema.Types.ObjectId,
      ref: "StudyTrack",
      default: null,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: STUDY_ITEM_TYPES,
      default: "concept",
    },
    notes: {
      type: String,
      default: "",
    },
    link: {
      type: String,
      default: "",
      trim: true,
    },
    pinnedToToday: {
      type: Boolean,
      default: false,
    },
    done: {
      type: Boolean,
      default: false,
      index: true,
    },
    completedDate: {
      type: String,
      default: null,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

StudyItemSchema.index({ userId: 1, completedDate: 1 });
StudyItemSchema.index({ userId: 1, trackId: 1 });

const existingStudyItem = models.StudyItem as Model<IStudyItem> | undefined;
if (existingStudyItem && !existingStudyItem.schema.path("pinnedToToday")) {
  deleteModel("StudyItem");
}

export const StudyItem: Model<IStudyItem> =
  (models.StudyItem as Model<IStudyItem>) ||
  model<IStudyItem>("StudyItem", StudyItemSchema);
