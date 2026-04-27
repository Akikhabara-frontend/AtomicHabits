import "dotenv/config";
import { connectDB } from "../config/db.js";
import Book from "../models/Book.js";
import Embedding from "../models/Embedding.js";
import { searchBook, chatWithBook } from "../services/ragService.js";

/**
 * Verify that the book setup is complete and working
 */
async function verifyBookSetup() {
  try {
    console.log("🔍 Verifying book setup...\n");

    // Connect to database
    await connectDB();
    console.log("✅ Database connected\n");

    // Check if book exists
    const book = await Book.findOne();
    if (!book) {
      console.error("❌ No book found in database!");
      console.log("   Run: npx tsx src/scripts/parsePdfToBook.ts <path-to-pdf>");
      process.exit(1);
    }

    console.log("✅ Book found:");
    console.log(`   Title: ${book.title}`);
    console.log(`   Author: ${book.author}`);
    console.log(`   Chapters: ${book.chapters.length}`);
    const totalPages = book.chapters.reduce((sum, ch) => sum + ch.pages.length, 0);
    console.log(`   Total Pages: ${totalPages}`);
    console.log(`   Book ID: ${book._id}\n`);

    // Check if embeddings exist
    const embeddingCount = await Embedding.countDocuments({});
    if (embeddingCount === 0) {
      console.warn("⚠️  No embeddings found!");
      console.log("   Run: npx tsx src/scripts/generateEmbeddings.ts");
      console.log("   Or re-run parsePdfToBook.ts (it generates embeddings automatically)\n");
    } else {
      console.log(`✅ Embeddings found: ${embeddingCount} chunks\n`);
    }

    // Check OpenAI API key
    if (!process.env.OPENAI_API_KEY) {
      console.warn("⚠️  OPENAI_API_KEY not set in environment");
      console.log("   RAG features will not work without it\n");
    } else {
      console.log("✅ OPENAI_API_KEY is set\n");
    }

    // Test semantic search (if embeddings exist and API key is set)
    if (embeddingCount > 0 && process.env.OPENAI_API_KEY) {
      console.log("🧪 Testing semantic search...");
      try {
        const testQuery = "What are the four laws of behavior change?";
        const results = await searchBook(testQuery, 3);
        
        if (results.length === 0) {
          console.warn("⚠️  Search returned no results");
          console.log("   This might indicate low similarity scores or missing content\n");
        } else {
          console.log(`✅ Search working! Found ${results.length} relevant passages:`);
          results.forEach((r, idx) => {
            console.log(`   ${idx + 1}. Chapter ${r.chapterNumber}, Page ${r.pageNumber} (similarity: ${r.similarity.toFixed(3)})`);
            console.log(`      Preview: ${r.text.substring(0, 100)}...`);
          });
          console.log();
        }
      } catch (error: any) {
        console.error("❌ Search test failed:", error.message);
        console.log();
      }

      // Test RAG chat
      console.log("🧪 Testing RAG chat...");
      try {
        const testMessage = "What is habit stacking?";
        const chatResult = await chatWithBook(testMessage, []);
        
        if (chatResult.sources.length === 0) {
          console.warn("⚠️  Chat returned no sources");
        } else {
          console.log(`✅ Chat working! Found ${chatResult.sources.length} sources`);
        }
        
        console.log(`   Response: ${chatResult.response.substring(0, 200)}...`);
        console.log();
      } catch (error: any) {
        console.error("❌ Chat test failed:", error.message);
        console.log();
      }
    } else {
      console.log("⏭️  Skipping search/chat tests (embeddings or API key missing)\n");
    }

    // Summary
    console.log("📊 Setup Summary:");
    console.log(`   ✅ Book: ${book.title} (${book.chapters.length} chapters, ${totalPages} pages)`);
    console.log(`   ${embeddingCount > 0 ? "✅" : "❌"} Embeddings: ${embeddingCount} chunks`);
    console.log(`   ${process.env.OPENAI_API_KEY ? "✅" : "❌"} OpenAI API Key: ${process.env.OPENAI_API_KEY ? "Set" : "Not set"}`);
    
    if (embeddingCount > 0 && process.env.OPENAI_API_KEY) {
      console.log("\n🎉 Everything looks good! The RAG system should work correctly.");
    } else {
      console.log("\n⚠️  Some components are missing. Please complete the setup:");
      if (embeddingCount === 0) {
        console.log("   - Generate embeddings: npx tsx src/scripts/generateEmbeddings.ts");
      }
      if (!process.env.OPENAI_API_KEY) {
        console.log("   - Add OPENAI_API_KEY to your .env file");
      }
    }

    process.exit(0);
  } catch (error) {
    console.error("❌ Verification failed:", error);
    process.exit(1);
  }
}

verifyBookSetup();

