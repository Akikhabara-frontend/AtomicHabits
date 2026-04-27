import { Router, Response } from "express";
import Book from "../models/Book.js";
import { authMiddleware, AuthRequest } from "../middleware/authMiddleware.js";
import { searchBook, chatWithBook } from "../services/ragService.js";

const router = Router();

// GET /api/book - Get book content
router.get("/", async (_req, res: Response): Promise<void> => {
  try {
    const book = await Book.findOne().sort({ createdAt: -1 });

    if (!book) {
      res.status(404).json({ error: "Book not found" });
      return;
    }

    res.json({ book });
  } catch (error) {
    console.error("Get book error:", error);
    res.status(500).json({ error: "Failed to get book" });
  }
});

// GET /api/book/chapter/:chapterNumber - Get specific chapter
router.get(
  "/chapter/:chapterNumber",
  async (req, res: Response): Promise<void> => {
    try {
      const chapterNumber = parseInt(req.params.chapterNumber);

      const book = await Book.findOne();
      if (!book) {
        res.status(404).json({ error: "Book not found" });
        return;
      }

      const chapter = book.chapters.find(
        (c) => c.chapterNumber === chapterNumber
      );

      if (!chapter) {
        res.status(404).json({ error: "Chapter not found" });
        return;
      }

      res.json({ chapter, bookTitle: book.title, bookAuthor: book.author });
    } catch (error) {
      console.error("Get chapter error:", error);
      res.status(500).json({ error: "Failed to get chapter" });
    }
  }
);

// GET /api/book/chapter/:chapterNumber/page/:pageNumber - Get specific page
router.get(
  "/chapter/:chapterNumber/page/:pageNumber",
  async (req, res: Response): Promise<void> => {
    try {
      const chapterNumber = parseInt(req.params.chapterNumber);
      const pageNumber = parseInt(req.params.pageNumber);

      const book = await Book.findOne();
      if (!book) {
        res.status(404).json({ error: "Book not found" });
        return;
      }

      const chapter = book.chapters.find(
        (c) => c.chapterNumber === chapterNumber
      );

      if (!chapter) {
        res.status(404).json({ error: "Chapter not found" });
        return;
      }

      const page = chapter.pages.find((p) => p.pageNumber === pageNumber);

      if (!page) {
        res.status(404).json({ error: "Page not found" });
        return;
      }

      res.json({
        page,
        chapter: {
          chapterNumber: chapter.chapterNumber,
          title: chapter.title,
        },
        bookTitle: book.title,
        bookAuthor: book.author,
      });
    } catch (error) {
      console.error("Get page error:", error);
      res.status(500).json({ error: "Failed to get page" });
    }
  }
);

// POST /api/book/search - Semantic search in the book (protected)
router.post(
  "/search",
  authMiddleware,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { query, limit = 5 } = req.body;

      if (!query || typeof query !== "string") {
        res.status(400).json({ error: "Query is required" });
        return;
      }

      const results = await searchBook(query, limit);

      res.json({ results, query });
    } catch (error) {
      console.error("Search error:", error);
      res.status(500).json({ error: "Failed to search book" });
    }
  }
);

// POST /api/book/chat - Chat with the book using RAG (protected)
router.post(
  "/chat",
  authMiddleware,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { message, history = [] } = req.body;

      if (!message || typeof message !== "string") {
        res.status(400).json({ error: "Message is required" });
        return;
      }

      const result = await chatWithBook(message, history);

      res.json(result);
    } catch (error) {
      console.error("Chat error:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      console.error("Error details:", errorMessage);
      res.status(500).json({ 
        error: "Failed to generate chat response",
        details: errorMessage 
      });
    }
  }
);

export default router;

