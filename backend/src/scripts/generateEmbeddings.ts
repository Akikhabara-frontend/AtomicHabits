import "dotenv/config";
import { connectDB } from "../config/db.js";
import Book from "../models/Book.js";
import { generateAllEmbeddings } from "../services/ragService.js";

const bookId = process.argv[2];

async function generateEmbeddings() {
  try {
    if (!bookId) {
      console.error("Usage: npx tsx src/scripts/generateEmbeddings.ts <bookId>");
      console.error("\nOr run without ID to use the first book in database:");
      process.exit(1);
    }

    await connectDB();

    let targetBookId = bookId;

    // If no ID provided, use the first book
    if (!targetBookId) {
      const book = await Book.findOne();
      if (!book) {
        console.error("No book found in database. Run seedBook.ts first.");
        process.exit(1);
      }
      targetBookId = book._id.toString();
    }

    const book = await Book.findById(targetBookId);
    if (!book) {
      console.error(`Book with ID ${targetBookId} not found`);
      process.exit(1);
    }

    console.log(`📚 Generating embeddings for: ${book.title}`);
    console.log(`This may take a while depending on the book size...\n`);

    await generateAllEmbeddings(targetBookId);

    console.log("\n✅ Embeddings generation complete!");
    process.exit(0);
  } catch (error) {
    console.error("Error generating embeddings:", error);
    process.exit(1);
  }
}

generateEmbeddings();

