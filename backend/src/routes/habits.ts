import { Router, Request, Response } from "express";
import Habit from "../models/Habit.js";
import { authMiddleware, AuthRequest } from "../middleware/authMiddleware.js";
import { defaultHabits } from "../data/defaultHabits.js";

const router = Router();

// GET /api/habits - Get all habits (seeds defaults if DB is empty)
router.get("/", async (_req: Request, res: Response): Promise<void> => {
  try {
    let habits = await Habit.find().sort({ createdAt: -1 });
    if (habits.length === 0) {
      await Habit.insertMany(defaultHabits);
      habits = await Habit.find().sort({ createdAt: -1 });
      console.log(`Seeded ${habits.length} default habits`);
    }
    res.json({ habits });
  } catch (error) {
    console.error("Get habits error:", error);
    res.status(500).json({ error: "Failed to get habits" });
  }
});

// GET /api/habits/category/:category - Get habits by category (must be before /:id)
router.get(
  "/category/:category",
  async (req: Request, res: Response): Promise<void> => {
    try {
      const habits = await Habit.find({ category: req.params.category });
      res.json({ habits });
    } catch (error) {
      console.error("Get habits by category error:", error);
      res.status(500).json({ error: "Failed to get habits" });
    }
  }
);

// GET /api/habits/:id - Get single habit
router.get("/:id", async (req: Request, res: Response): Promise<void> => {
  try {
    const habit = await Habit.findById(req.params.id);

    if (!habit) {
      res.status(404).json({ error: "Habit not found" });
      return;
    }

    res.json({ habit });
  } catch (error) {
    console.error("Get habit error:", error);
    res.status(500).json({ error: "Failed to get habit" });
  }
});

// POST /api/habits - Create new habit (protected)
router.post(
  "/",
  authMiddleware,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { title, description, difficulty, category, xpReward } = req.body;

      if (!title) {
        res.status(400).json({ error: "Title is required" });
        return;
      }

      const habit = await Habit.create({
        title: title.trim(),
        description: description?.trim() || "",
        difficulty: difficulty || "easy",
        category: category || "general",
        xpReward: xpReward || 10,
      });

      res.status(201).json({ habit });
    } catch (error) {
      console.error("Create habit error:", error);
      res.status(500).json({ error: "Failed to create habit" });
    }
  }
);

// PUT /api/habits/:id - Update habit (protected)
router.put(
  "/:id",
  authMiddleware,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { title, description, difficulty, category, xpReward } = req.body;

      const habit = await Habit.findByIdAndUpdate(
        req.params.id,
        {
          ...(title && { title: title.trim() }),
          ...(description !== undefined && { description: description.trim() }),
          ...(difficulty && { difficulty }),
          ...(category && { category }),
          ...(xpReward && { xpReward }),
        },
        { new: true, runValidators: true }
      );

      if (!habit) {
        res.status(404).json({ error: "Habit not found" });
        return;
      }

      res.json({ habit });
    } catch (error) {
      console.error("Update habit error:", error);
      res.status(500).json({ error: "Failed to update habit" });
    }
  }
);

// DELETE /api/habits/:id - Delete habit (protected)
router.delete(
  "/:id",
  authMiddleware,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const habit = await Habit.findByIdAndDelete(req.params.id);

      if (!habit) {
        res.status(404).json({ error: "Habit not found" });
        return;
      }

      res.json({ message: "Habit deleted successfully" });
    } catch (error) {
      console.error("Delete habit error:", error);
      res.status(500).json({ error: "Failed to delete habit" });
    }
  }
);

export default router;

