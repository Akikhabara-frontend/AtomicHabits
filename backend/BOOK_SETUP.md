# 📚 Book Setup Guide - Atomic Habits

This guide explains how to add the full Atomic Habits book content to enable RAG (Retrieval Augmented Generation) features.

## 🚀 Quick Start: Using a PDF (Recommended)

If you have a PDF file of the book, this is the easiest method:

1. **Install dependencies:**
   ```bash
   cd backend
   npm install
   ```

2. **Place your PDF file** in the backend directory (or provide the full path)

3. **Run the PDF parser:**
   ```bash
   npx tsx src/scripts/parsePdfToBook.ts ./atomic-habits.pdf
   ```

   Or with full path:
   ```bash
   npx tsx src/scripts/parsePdfToBook.ts "C:\path\to\atomic-habits.pdf"
   ```

   This will:
   - Extract text from the PDF
   - Automatically detect chapters
   - Split content into pages (~300 words per page)
   - Seed the book into MongoDB
   - Generate embeddings automatically (unless you use `--no-embeddings` flag)

4. **Done!** The book is ready to use.

**Note:** The parser automatically detects chapter titles. If chapters aren't detected correctly, you can manually edit the book in MongoDB or use the manual method below.

---

## 📝 Manual Method: Add Book Content Manually

If you prefer to add content manually or the PDF parser doesn't work well:

### Step 1: Add Book Content

Edit `backend/src/scripts/seedBook.ts` and replace the `bookContent` object with the actual book content.

### Structure:

```typescript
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
          content: "Full page text here...",
        },
        {
          pageNumber: 2,
          content: "Next page text here...",
        },
        // Add all pages for chapter 1
      ],
    },
    {
      chapterNumber: 2,
      title: "How Your Habits Shape Your Identity",
      pages: [
        // Add pages for chapter 2
      ],
    },
    // Add all chapters...
  ],
};
```

### Tips:
- Break content into logical pages (roughly 200-500 words per page)
- Keep page numbers sequential within each chapter
- Chapter numbers should be sequential (1, 2, 3, ...)
- You can copy-paste text from a PDF or ebook

## Step 2: Seed the Book

Run the seed script:

```bash
cd backend
npx tsx src/scripts/seedBook.ts
```

This will:
- Create the book document in MongoDB
- Display the book ID

## Step 3: Generate Embeddings

After seeding, generate vector embeddings for semantic search:

```bash
npx tsx src/scripts/generateEmbeddings.ts
```

Or with a specific book ID:

```bash
npx tsx src/scripts/generateEmbeddings.ts <bookId>
```

**Note:** This process:
- Takes time (depends on book size, ~100ms per chunk)
- Uses OpenAI API (costs ~$0.02 per 1M tokens for embeddings)
- Creates embeddings for each text chunk (~800 tokens each)
- Stores them in MongoDB for fast semantic search

## Step 4: Test

1. Start the backend: `npm run dev`
2. Visit `/ask-the-book` in the frontend
3. Ask questions like:
   - "What are the 4 laws of behavior change?"
   - "How do I build better habits?"
   - "What is habit stacking?"

The AI will answer based on the book content and provide source citations!

## Environment Variables

Make sure your `.env` includes:

```env
OPENAI_API_KEY=sk-your-key-here
MONGODB_URI=your-mongodb-uri
```

## Troubleshooting

**"Book not found" error:**
- Run `seedBook.ts` first

**"Failed to generate embedding" error:**
- Check your `OPENAI_API_KEY` is set correctly
- Verify you have API credits on OpenAI

**Chat returns generic answers:**
- Make sure embeddings were generated successfully
- Check MongoDB has Embedding documents

**Slow search:**
- Embeddings are stored in MongoDB, should be fast
- If slow, check MongoDB connection and indexes

