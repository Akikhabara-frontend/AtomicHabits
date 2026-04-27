import mongoose, { Schema, Document, Model } from "mongoose";

export type Difficulty = "easy" | "medium" | "hard";

export interface IHabit extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  description: string;
  difficulty: Difficulty;
  xpReward: number;
  category: string;
  createdAt: Date;
  updatedAt: Date;
}

const HabitSchema = new Schema<IHabit>(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
    },
    description: {
      type: String,
      default: "",
    },
    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      default: "easy",
    },
    xpReward: {
      type: Number,
      default: 10,
    },
    category: {
      type: String,
      default: "general",
    },
  },
  { timestamps: true }
);

const Habit: Model<IHabit> =
  mongoose.models.Habit || mongoose.model<IHabit>("Habit", HabitSchema);

export default Habit;

