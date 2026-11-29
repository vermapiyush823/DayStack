import {
  Schema,
  model,
  models,
  type Document,
  type Model,
  type Types,
} from "mongoose";

export const WORK_TASK_STATUSES = ["todo", "doing", "done", "blocked"] as const;
export type WorkTaskStatus = (typeof WORK_TASK_STATUSES)[number];

export interface IWorkTask extends Document {
  userId: Types.ObjectId;
  title: string;
  isTopThree: boolean;
  status: WorkTaskStatus;
  scheduledDate?: string;
  focusedMinutes: number;
  completedAt: Date | null;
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
    isTopThree: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: WORK_TASK_STATUSES,
      default: "todo",
    },
    scheduledDate: {
      type: String,
      index: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    focusedMinutes: {
      type: Number,
      default: 0,
      min: 0,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

WorkTaskSchema.index({ userId: 1, scheduledDate: 1 });

export const WorkTask: Model<IWorkTask> =
  (models.WorkTask as Model<IWorkTask>) ||
  model<IWorkTask>("WorkTask", WorkTaskSchema);
