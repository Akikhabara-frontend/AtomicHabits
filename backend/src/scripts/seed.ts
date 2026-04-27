import "dotenv/config";
import { connectDB } from "../config/db.js";
import Habit from "../models/Habit.js";
import { defaultHabits } from "../data/defaultHabits.js";

async function seed() {
  try {
    await connectDB();

    // Clear existing habits
    await Habit.deleteMany({});
    console.log("Cleared existing habits");

    // Insert seed data
    await Habit.insertMany(defaultHabits);
    console.log(`✅ Seeded ${defaultHabits.length} habits`);

    process.exit(0);
  } catch (error) {
    console.error("Seed error:", error);
    process.exit(1);
  }
}

seed();

