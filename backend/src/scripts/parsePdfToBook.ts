import "dotenv/config";
import * as fs from "fs";
import * as path from "path";
import pdf from "pdf-parse";
import { connectDB } from "../config/db.js";
import Book from "../models/Book.js";
import { generateAllEmbeddings } from "../services/ragService.js";

// Configuration
const WORDS_PER_PAGE = 300; // Approximate words per page (adjust based on your PDF)
const MIN_CHAPTER_WORDS = 500; // Minimum words to consider it a chapter

// Common chapter patterns to detect
const CHAPTER_PATTERNS = [
  /^chapter\s+\d+/i,
  /^part\s+\d+/i,
  /^\d+\.\s+[A-Z]/,
  /^[A-Z][A-Z\s]{10,}/, // All caps titles
];

interface Chapter {
  chapterNumber: number;
  title: string;
  pages: Array<{
    pageNumber: number;
    content: string;
  }>;
}

/**
 * Split text into words
 */
function splitIntoWords(text: string): string[] {
  return text.split(/\s+/).filter((w) => w.length > 0);
}

/**
 * Check if a line looks like a chapter title
 */
function isChapterTitle(line: string, prevLine: string = ""): boolean {
  const trimmed = line.trim();
  
  // Must be relatively short (chapter titles are usually short)
  if (trimmed.length > 100) return false;
  
  // Check against patterns
  for (const pattern of CHAPTER_PATTERNS) {
    if (pattern.test(trimmed)) return true;
  }
  
  // Check if it's all caps and reasonable length (likely a title)
  if (trimmed === trimmed.toUpperCase() && trimmed.length > 10 && trimmed.length < 80) {
    // Make sure previous line wasn't also all caps (avoid false positives)
    if (prevLine.trim() !== prevLine.trim().toUpperCase()) {
      return true;
    }
  }
  
  return false;
}

/**
 * Parse PDF text into chapters and pages
 */
function parseBookContent(
  text: string,
  title: string = "Atomic Habits",
  author: string = "James Clear"
): { chapters: Chapter[] } {
  const lines = text.split(/\n/).map((l) => l.trim()).filter((l) => l.length > 0);
  const chapters: Chapter[] = [];
  
  let currentChapter: Chapter | null = null;
  let currentPageContent: string[] = [];
  let currentPageWords = 0;
  let pageNumber = 1;
  let chapterNumber = 1;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const prevLine = i > 0 ? lines[i - 1] : "";
    const words = splitIntoWords(line);
    
    // Check if this line is a chapter title
    if (isChapterTitle(line, prevLine) && words.length < 20) {
      // Save current page if we have content
      if (currentChapter && currentPageContent.length > 0) {
        currentChapter.pages.push({
          pageNumber: pageNumber++,
          content: currentPageContent.join(" "),
        });
        currentPageContent = [];
        currentPageWords = 0;
      }
      
      // Start new chapter
      if (currentChapter && currentChapter.pages.length > 0) {
        chapters.push(currentChapter);
      }
      
      currentChapter = {
        chapterNumber: chapterNumber++,
        title: line,
        pages: [],
      };
      
      continue;
    }
    
    // If no chapter started yet, start one
    if (!currentChapter) {
      currentChapter = {
        chapterNumber: chapterNumber++,
        title: "Introduction",
        pages: [],
      };
    }
    
    // Add line to current page
    currentPageContent.push(line);
    currentPageWords += words.length;
    
    // If page is full enough, start a new page
    if (currentPageWords >= WORDS_PER_PAGE) {
      currentChapter.pages.push({
        pageNumber: pageNumber++,
        content: currentPageContent.join(" "),
      });
      currentPageContent = [];
      currentPageWords = 0;
    }
  }
  
  // Save last page
  if (currentChapter) {
    if (currentPageContent.length > 0) {
      currentChapter.pages.push({
        pageNumber: pageNumber++,
        content: currentPageContent.join(" "),
      });
    }
    
    if (currentChapter.pages.length > 0) {
      chapters.push(currentChapter);
    }
  }
  
  // Clean up chapters (remove very short ones, they're probably not real chapters)
  const cleanedChapters = chapters.filter(
    (ch) => ch.pages.reduce((sum, p) => sum + splitIntoWords(p.content).length, 0) >= MIN_CHAPTER_WORDS
  );
  
  return { chapters: cleanedChapters };
}

/**
 * Main function to parse PDF and seed book
 */
async function parsePdfToBook(pdfPath: string, generateEmbeddingsFlag: boolean = true) {
  try {
    // Check if file exists
    if (!fs.existsSync(pdfPath)) {
      console.error(`❌ PDF file not found: ${pdfPath}`);
      process.exit(1);
    }
    
    console.log(`📖 Reading PDF: ${pdfPath}`);
    
    // Read PDF file
    const dataBuffer = fs.readFileSync(pdfPath);
    const pdfData = await pdf(dataBuffer);
    
    console.log(`✅ PDF parsed successfully`);
    console.log(`   Pages: ${pdfData.numpages}`);
    console.log(`   Text length: ${pdfData.text.length} characters`);
    
    // Parse into chapters and pages
    console.log(`\n📚 Parsing content into chapters and pages...`);
    const { chapters } = parseBookContent(pdfData.text);
    
    console.log(`✅ Parsed into ${chapters.length} chapters`);
    chapters.forEach((ch, idx) => {
      const totalWords = ch.pages.reduce(
        (sum, p) => sum + splitIntoWords(p.content).length,
        0
      );
      console.log(`   Chapter ${ch.chapterNumber}: "${ch.title}" (${ch.pages.length} pages, ~${totalWords} words)`);
    });
    
    // Connect to database
    await connectDB();
    
    // Check if book already exists
    const existingBook = await Book.findOne({ title: "Atomic Habits" });
    if (existingBook) {
      console.log(`\n⚠️  Book already exists. Deleting old version...`);
      await Book.deleteOne({ _id: existingBook._id });
    }
    
    // Create the book
    const book = await Book.create({
      title: "Atomic Habits",
      author: "James Clear",
      chapters,
    });
    
    console.log(`\n✅ Book created successfully!`);
    console.log(`   Book ID: ${book._id}`);
    console.log(`   Total chapters: ${book.chapters.length}`);
    console.log(`   Total pages: ${book.chapters.reduce((sum, ch) => sum + ch.pages.length, 0)}`);
    
    // Generate embeddings if requested
    if (generateEmbeddingsFlag) {
      console.log(`\n📚 Generating embeddings (this may take a while)...`);
      try {
        await generateAllEmbeddings(book._id.toString());
        console.log(`\n✅ All done! The book is ready to use.`);
      } catch (error) {
        console.error(`\n⚠️  Failed to generate embeddings:`, error);
        console.log(`\nYou can generate embeddings later by running:`);
        console.log(`  npx tsx src/scripts/generateEmbeddings.ts ${book._id}`);
      }
    } else {
      console.log(`\n💡 To generate embeddings, run:`);
      console.log(`  npx tsx src/scripts/generateEmbeddings.ts ${book._id}`);
    }
    
    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

// Get PDF path from command line arguments
const pdfPath = process.argv[2];
const skipEmbeddings = process.argv[3] === "--no-embeddings";

if (!pdfPath) {
  console.error("Usage: npx tsx src/scripts/parsePdfToBook.ts <path-to-pdf> [--no-embeddings]");
  console.error("\nExample:");
  console.error("  npx tsx src/scripts/parsePdfToBook.ts ./atomic-habits.pdf");
  console.error("  npx tsx src/scripts/parsePdfToBook.ts ./atomic-habits.pdf --no-embeddings");
  process.exit(1);
}

parsePdfToBook(pdfPath, !skipEmbeddings);

