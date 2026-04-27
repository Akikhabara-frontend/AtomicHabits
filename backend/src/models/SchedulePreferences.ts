import mongoose, { Schema, Document, Model } from "mongoose";

export interface ITimeSlot {
  start: string; // "09:00"
  end: string;   // "10:00"
  label?: string; // "Morning", "After work"
}

export interface ISchedulePreferences extends Document {
  userId: mongoose.Types.ObjectId;
  wakeTime: string;      // "07:00"
  sleepTime: string;     // "23:00"
  freeTimeSlots: ITimeSlot[];
  goals: string[];       // ["fitness", "productivity", "mindfulness"]
  preferredHabitDuration: number; // minutes per habit slot, default 15
  timezone?: string;     // "Europe/Almaty"
  createdAt: Date;
  updatedAt: Date;
}

const TimeSlotSchema = new Schema<ITimeSlot>(
  {
    start: { type: String, required: true },
    end: { type: String, required: true },
    label: { type: String },
  },
  { _id: false }
);

const SchedulePreferencesSchema = new Schema<ISchedulePreferences>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    wakeTime: { type: String, default: "07:00" },
    sleepTime: { type: String, default: "23:00" },
    freeTimeSlots: {
      type: [TimeSlotSchema],
      default: [
        { start: "07:00", end: "08:00", label: "Morning" },
        { start: "12:00", end: "13:00", label: "Lunch break" },
        { start: "18:00", end: "22:00", label: "Evening" },
      ],
    },
    goals: {
      type: [String],
      default: ["general"],
    },
    preferredHabitDuration: { type: Number, default: 15 },
    timezone: { type: String },
  },
  { timestamps: true }
);

const SchedulePreferences: Model<ISchedulePreferences> =
  mongoose.models.SchedulePreferences ||
  mongoose.model<ISchedulePreferences>("SchedulePreferences", SchedulePreferencesSchema);

export default SchedulePreferences;
