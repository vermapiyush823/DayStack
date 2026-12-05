import {
  Schema,
  deleteModel,
  model,
  models,
  type Document,
  type Model,
  type Types,
} from "mongoose";
import { WORK_TASK_BUCKETS, type WorkTaskBucket } from "@/lib/work-utils";

export { WORK_TASK_BUCKETS, type WorkTaskBucket };

export interface IWorkTask extends Document {
  userId: Types.ObjectId;
  title: string;
  notes: string;
  link: string;
  bucket: WorkTaskBucket;
  done: boolean;
  completedDate: string | null;
  scheduledDate: string | null;
  pinnedToToday: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const WorkTaskSchema = new Schema<IWorkTask>(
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
    notes: {
      type: String,
      default: "",
    },
    link: {
      type: String,
      default: "",
      trim: true,
    },
    bucket: {
      type: String,
      enum: WORK_TASK_BUCKETS,
      default: "today",
      index: true,
    },
    done: {
      type: Boolean,
      default: false,
      index: true,
    },
    completedDate: {
      type: String,
      default: null,
    },
    scheduledDate: {
      type: String,
      default: null,
      index: true,
    },
    pinnedToToday: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

WorkTaskSchema.index({ userId: 1, bucket: 1, done: 1 });

const existingWorkTask = models.WorkTask as Model<IWorkTask> | undefined;
if (existingWorkTask && !existingWorkTask.schema.path("bucket")) {
  deleteModel("WorkTask");
}

export const WorkTask: Model<IWorkTask> =
  (models.WorkTask as Model<IWorkTask>) ||
  model<IWorkTask>("WorkTask", WorkTaskSchema);
