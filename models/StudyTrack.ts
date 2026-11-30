import {
  Schema,
  model,
  models,
  type Document,
  type Model,
  type Types,
} from "mongoose";

export interface IStudyTrack extends Document {
  userId: Types.ObjectId;
  name: string;
  color: string;
  order: number;
  createdAt: Date;
}

const StudyTrackSchema = new Schema<IStudyTrack>({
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
  color: {
    type: String,
    default: "#10B981",
    trim: true,
  },
  order: {
    type: Number,
    default: 0,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

StudyTrackSchema.index({ userId: 1, order: 1, createdAt: 1 });

export const StudyTrack: Model<IStudyTrack> =
  (models.StudyTrack as Model<IStudyTrack>) ||
  model<IStudyTrack>("StudyTrack", StudyTrackSchema);
