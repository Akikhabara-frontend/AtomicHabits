import "dotenv/config";
import { connectDB } from "../config/db.js";
import Book from "../models/Book.js";
import { generateAllEmbeddings } from "../services/ragService.js";

// Template: Replace this with actual Atomic Habits book content
// Structure: chapters with pages containing the actual text
const bookContent = {
  title: "Atomic Habits",
  author: "James Clear",
  chapters: [
    {
      chapterNumber: 1,
      title: "The Surprising Power of Atomic Habits",
      pages: [
        {
          pageNumber: 1,
          content: `Small changes that seem insignificant at first glance will compound into remarkable results if you're willing to stick with them for years. We all deal with setbacks but in the long run, the quality of our lives often depends on the quality of our habits. With the same habits, you'll end up with the same results. But with better habits, anything is possible.`,
        },
        {
          pageNumber: 2,
          content: `Habits are the compound interest of self-improvement. The same way that money multiplies through compound interest, the effects of your habits multiply as you repeat them. They seem to make little difference on any given day and yet the impact they deliver over the months and years can be enormous. It is only when looking back two, five, or perhaps ten years later that the value of good habits and the cost of bad ones becomes strikingly apparent.`,
        },
        // Add more pages here...
      ],
    },
    {
      chapterNumber: 2,
      title: "How Your Habits Shape Your Identity (and Vice Versa)",
      pages: [
        {
          pageNumber: 1,
          content: `There are three levels of change: outcome change, process change, and identity change. The most effective way to change your habits is to focus not on what you want to achieve, but on who you wish to become. Your identity emerges out of your habits. Every action is a vote for the type of person you wish to become.`,
        },
        // Add more pages here...
      ],
    },
    // Add more chapters here...
    // You can add all chapters of Atomic Habits following this structure
  ],
};

async function seedBook() {
  try {
    await connectDB();

    // Check if book already exists
    const existingBook = await Book.findOne({ title: "Atomic Habits" });
    if (existingBook) {
      console.log("Book already exists. Delete it first if you want to reseed.");
      console.log(`Book ID: ${existingBook._id}`);
      return;
    }

    // Create the book
    const book = await Book.create(bookContent);
    console.log(`✅ Created book: ${book.title} by ${book.author}`);
    console.log(`Book ID: ${book._id}`);

    // Generate embeddings for the book
    console.log("\n📚 Generating embeddings...");
    await generateAllEmbeddings(book._id.toString());

    console.log("\n✅ Book seeding complete!");
    console.log("\nTo generate embeddings, run:");
    console.log(`  npx tsx src/scripts/generateEmbeddings.ts ${book._id}`);

    process.exit(0);
  } catch (error) {
    console.error("Seed error:", error);
    process.exit(1);
  }
}

seedBook();

