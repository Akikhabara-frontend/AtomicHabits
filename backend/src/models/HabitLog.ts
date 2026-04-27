import mongoose, { Schema, Document, Model } from "mongoose";

export interface IHabitLog extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  habitId: mongoose.Types.ObjectId;
  date: string; // YYYY-MM-DD format for easy querying
  completed: boolean;
  completedAt: Date | null;
  count: number; // completions this day (for multi-per-day habits)
  xpAwarded: number;
  createdAt: Date;
  updatedAt: Date;
}

const HabitLogSchema = new Schema<IHabitLog>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required"],
      index: true,
    },
    habitId: {
      type: Schema.Types.ObjectId,
      ref: "Habit",
      required: [true, "Habit ID is required"],
      index: true,
    },
    date: {
      type: String,
      required: [true, "Date is required"],
      match: [/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"],
      index: true,
    },
    completed: {
      type: Boolean,
      default: false,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    count: {
      type: Number,
      default: 1,
    },
    xpAwarded: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

// Compound index to ensure one log per user+habit+date
HabitLogSchema.index({ userId: 1, habitId: 1, date: 1 }, { unique: true });

// Index for analytics queries
HabitLogSchema.index({ userId: 1, date: 1 });

const HabitLog: Model<IHabitLog> =
  mongoose.models.HabitLog || mongoose.model<IHabitLog>("HabitLog", HabitLogSchema);

export default HabitLog;

