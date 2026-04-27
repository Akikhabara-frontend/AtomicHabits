import mongoose, { Schema, Document, Model } from "mongoose";

export type FrequencyType = "daily" | "weekly";

export interface IUserHabit extends Document {
  userId: mongoose.Types.ObjectId;
  habitId: mongoose.Types.ObjectId;
  frequencyType: FrequencyType;
  targetCount: number; // times per day or per week
  createdAt: Date;
  updatedAt: Date;
}

const UserHabitSchema = new Schema<IUserHabit>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    habitId: {
      type: Schema.Types.ObjectId,
      ref: "Habit",
      required: true,
      index: true,
    },
    frequencyType: {
      type: String,
      enum: ["daily", "weekly"],
      default: "daily",
    },
    targetCount: {
      type: Number,
      default: 1,
      min: 1,
      max: 20,
    },
  },
  { timestamps: true }
);

// One preference per user+habit
UserHabitSchema.index({ userId: 1, habitId: 1 }, { unique: true });

const UserHabit: Model<IUserHabit> =
  mongoose.models.UserHabit ||
  mongoose.model<IUserHabit>("UserHabit", UserHabitSchema);

export default UserHabit;
