import { MongoTailableCursorError } from "mongodb";
import mongoose, { Schema } from "mongoose";

const subTaskSchema = new Schema(
  {
    title: {
      type: String,
      require: true,
      trim: true,
    },
    assignedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    isCompleted: {
      type: Boolean,
      default: false,
      required: true
    },
    task: {
      type: Schema.Types.ObjectId,
      ref: "Task", 
      required: true
    }
  },
  { timestamps: true }
);

export const subTask = mongoose.model("SubTask", subTaskSchema);
