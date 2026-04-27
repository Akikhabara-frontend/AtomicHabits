"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import {
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Loader2,
  Menu,
  Search,
} from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { bookApi } from "@/lib/api";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

const BOOK_POSITION_KEY = "atomic-habits-book-position";

function BookContent() {
  const searchParams = useSearchParams();
  const [book, setBook] = useState<any>(null);
  const [currentChapter, setCurrentChapter] = useState(1);
  const [currentPageIndex, setCurrentPageIndex] = useState(0); // Index in pages array (0-based)
  const [isLoading, setIsLoading] = useState(true);
  const [showChapters, setShowChapters] = useState(false);
  const [highlightText, setHighlightText] = useState<string | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  // Save position to localStorage whenever chapter/page changes
  useEffect(() => {
    if (book && currentChapter && currentPageIndex >= 0) {
      try {
        localStorage.setItem(
          BOOK_POSITION_KEY,
          JSON.stringify({
            chapter: currentChapter,
            pageIndex: currentPageIndex,
          }),
        );
      } catch (error) {
        console.error("Failed to save book position:", error);
      }
    }
  }, [book, currentChapter, currentPageIndex]);

  // Get chapter/page from URL params (for navigation from search results) - PRIORITY
  // This should run BEFORE localStorage to ensure URL params take precedence
  useEffect(() => {
    if (!book || !book.chapters || book.chapters.length === 0) return;

    const chapter = searchParams.get("chapter");
    const page = searchParams.get("page");
    const highlight = searchParams.get("highlight");

    // If URL params exist, use them (they take priority over saved position)
    if (chapter) {
      const chapterNum = parseInt(chapter);
      if (!isNaN(chapterNum)) {
        const chapterData = book.chapters.find(
          (c: any) => c.chapterNumber === chapterNum,
        );
        if (chapterData) {
          setCurrentChapter(chapterNum);
          if (page) {
            const pageNum = parseInt(page);
            if (!isNaN(pageNum)) {
              const pageIndex = chapterData.pages.findIndex(
                (p: any) => p.pageNumber === pageNum,
              );
              if (pageIndex >= 0) {
                setCurrentPageIndex(pageIndex);
              } else {
                setCurrentPageIndex(0);
              }
            } else {
              setCurrentPageIndex(0);
            }
          } else {
            setCurrentPageIndex(0);
          }
        }
      }
    } else {
      // No URL params - load from localStorage
      try {
        const saved = localStorage.getItem(BOOK_POSITION_KEY);
        if (saved) {
          const position = JSON.parse(saved);
          const chapter = book.chapters.find(
            (c: any) => c.chapterNumber === position.chapter,
          );
          if (
            chapter &&
            chapter.pages &&
            chapter.pages.length > position.pageIndex
          ) {
            setCurrentChapter(position.chapter);
            setCurrentPageIndex(position.pageIndex);
          }
        }
      } catch (error) {
        console.error("Failed to load book position:", error);
      }
    }

    // Set highlight text if present
    if (highlight) {
      setHighlightText(decodeURIComponent(highlight));
    } else {
      setHighlightText(null);
    }
  }, [searchParams, book]);

  useEffect(() => {
    loadBook();
  }, []);

  // Initialize to first available chapter/page when book loads (if no saved position)
  useEffect(() => {
    if (book && book.chapters && book.chapters.length > 0) {
      // Check if current chapter exists
      const chapterExists = book.chapters.some(
        (c: any) => c.chapterNumber === currentChapter,
      );

      if (!chapterExists) {
        // Sort chapters by chapterNumber and get the first one
        const sortedChapters = [...book.chapters].sort(
          (a: any, b: any) => a.chapterNumber - b.chapterNumber,
        );
        const firstChapter = sortedChapters[0];
        if (firstChapter) {
          setCurrentChapter(firstChapter.chapterNumber);
          setCurrentPageIndex(0);
        }
      } else {
        // Chapter exists, make sure page index is valid
        const chapter = book.chapters.find(
          (c: any) => c.chapterNumber === currentChapter,
        );
        if (chapter && chapter.pages) {
          if (
            currentPageIndex >= chapter.pages.length ||
            currentPageIndex < 0
          ) {
            setCurrentPageIndex(0);
          }
        }
      }
    }
  }, [book, currentChapter]);

  // Scroll to highlighted text when it appears
  useEffect(() => {
    if (highlightText && contentRef.current) {
      // Small delay to ensure content is rendered
      setTimeout(() => {
        const mark = contentRef.current?.querySelector("mark");
        if (mark) {
          mark.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 100);
    }
  }, [highlightText, currentPageIndex, currentChapter]);

  const loadBook = async () => {
    try {
      const response = await bookApi.getBook();
      setBook(response.book);
    } catch (error) {
      console.error("Failed to load book:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const currentChapterData = book?.chapters?.find(
    (c: any) => c.chapterNumber === currentChapter,
  );
  const currentPageData = currentChapterData?.pages?.[currentPageIndex];

  const totalChapters = book?.chapters?.length || 0;
  const totalPagesInChapter = currentChapterData?.pages?.length || 0;

  // Calculate global page number (across all chapters)
  const calculateGlobalPageNumber = (): number => {
    if (!book || !currentChapterData) return 0;

    // Sort chapters by chapterNumber to ensure correct order
    const sortedChapters = [...book.chapters].sort(
      (a: any, b: any) => a.chapterNumber - b.chapterNumber,
    );

    let globalPage = 0;
    for (const chapter of sortedChapters) {
      if (chapter.chapterNumber === currentChapter) {
        globalPage += currentPageIndex + 1;
        break;
      }
      globalPage += chapter.pages?.length || 0;
    }
    return globalPage;
  };

  const totalGlobalPages =
    book?.chapters?.reduce(
      (sum: number, ch: any) => sum + (ch.pages?.length || 0),
      0,
    ) || 0;
  const globalPageNumber = calculateGlobalPageNumber();

  // Debug logging
  useEffect(() => {
    if (book) {
      console.log("Book loaded:", {
        totalChapters,
        currentChapter,
        currentPageIndex,
        currentChapterData: currentChapterData
          ? {
              chapterNumber: currentChapterData.chapterNumber,
              title: currentChapterData.title,
              pagesCount: currentChapterData.pages?.length || 0,
            }
          : null,
        currentPageData: currentPageData
          ? {
              pageNumber: currentPageData.pageNumber,
              contentLength: currentPageData.content?.length || 0,
              contentPreview:
                currentPageData.content?.substring(0, 50) || "NO CONTENT",
            }
          : null,
        globalPageNumber,
        totalGlobalPages,
      });
    }
  }, [
    book,
    currentChapter,
    currentPageIndex,
    currentChapterData,
    currentPageData,
    totalChapters,
    globalPageNumber,
    totalGlobalPages,
  ]);

  const goToPrevPage = () => {
    if (currentPageIndex > 0) {
      setCurrentPageIndex(currentPageIndex - 1);
      setHighlightText(null);
    } else {
      // Go to previous chapter's last page
      const sortedChapters = [...book.chapters].sort(
        (a: any, b: any) => a.chapterNumber - b.chapterNumber,
      );
      const currentIndex = sortedChapters.findIndex(
        (c: any) => c.chapterNumber === currentChapter,
      );
      if (currentIndex > 0) {
        const prevChapter = sortedChapters[currentIndex - 1];
        if (prevChapter && prevChapter.pages && prevChapter.pages.length > 0) {
          setCurrentChapter(prevChapter.chapterNumber);
          setCurrentPageIndex(prevChapter.pages.length - 1);
          setHighlightText(null);
        }
      }
    }
  };

  const goToNextPage = () => {
    if (currentPageIndex < totalPagesInChapter - 1) {
      setCurrentPageIndex(currentPageIndex + 1);
      setHighlightText(null);
    } else {
      // Go to next chapter's first page
      const sortedChapters = [...book.chapters].sort(
        (a: any, b: any) => a.chapterNumber - b.chapterNumber,
      );
      const currentIndex = sortedChapters.findIndex(
        (c: any) => c.chapterNumber === currentChapter,
      );
      if (currentIndex < sortedChapters.length - 1) {
        const nextChapter = sortedChapters[currentIndex + 1];
        if (nextChapter) {
          setCurrentChapter(nextChapter.chapterNumber);
          setCurrentPageIndex(0);
          setHighlightText(null);
        }
      }
    }
  };

  const goToChapter = (chapterNumber: number) => {
    setCurrentChapter(chapterNumber);
    setCurrentPageIndex(0);
    setShowChapters(false);
    setHighlightText(null);
  };

  // Highlight text in content
  const highlightContent = (
    content: string | undefined,
    highlight: string | null,
  ) => {
    if (!content) return <span>No content available</span>;

    if (!highlight) {
      return <span>{content}</span>;
    }

    // Normalize both content and highlight for better matching
    // Remove extra whitespace and normalize
    const normalizedContent = content.replace(/\s+/g, " ");
    const normalizedHighlight = highlight.replace(/\s+/g, " ").trim();

    // Try to find the highlight text in the content
    // Start with the full highlight text
    let highlightToUse = normalizedHighlight;
    let escaped = highlightToUse.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    // Check if the full highlight exists in content
    let testRegex = new RegExp(escaped, "gi");
    const fullMatch = testRegex.test(normalizedContent);

    // If exact match fails, try with first 50 characters (shorter snippet)
    if (!fullMatch) {
      const shorterSnippet = normalizedHighlight.substring(0, 50).trim();
      if (shorterSnippet.length > 10) {
        highlightToUse = shorterSnippet;
        escaped = highlightToUse.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      }
    }

    // Create regex for splitting (reset lastIndex by creating new instance)
    const regex = new RegExp(`(${escaped})`, "gi");
    const parts = normalizedContent.split(regex);

    return (
      <>
        {parts.map((part, idx) => {
          // Check if this part matches the highlight (case-insensitive)
          const testRegex = new RegExp(`^${escaped}$`, "i");
          if (testRegex.test(part)) {
            return (
              <mark
                key={idx}
                className="bg-yellow-200 text-warm-900 px-1 rounded font-medium"
              >
                {part}
              </mark>
            );
          }
          return <span key={idx}>{part}</span>;
        })}
      </>
    );
  };

  if (isLoading && !book) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 text-gold-500 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  if (!book) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">
          <p className="text-warm-500">
            Book not found. Please seed the book first.
          </p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="flex h-[calc(100vh-5rem)] gap-5 animate-fade-in">
        {/* Left: Chapter List */}
        <div
          className={`w-64 bg-white rounded-3xl shadow-card border border-cream-200 transition-all ${
            showChapters ? "block" : "hidden lg:block"
          }`}
        >
          <div className="p-5 border-b border-cream-200">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display font-semibold text-warm-900">
                Chapters
              </h3>
              <button
                onClick={() => setShowChapters(false)}
                className="lg:hidden text-warm-400 hover:text-warm-600"
              >
                ×
              </button>
            </div>
            <p className="text-sm text-warm-500">{book.title}</p>
            <p className="text-xs text-warm-400">by {book.author}</p>
          </div>
          <div className="overflow-y-auto max-h-[calc(100vh-12rem)] p-3">
            {book.chapters.map((chapter: any) => (
              <button
                key={chapter.chapterNumber}
                onClick={() => goToChapter(chapter.chapterNumber)}
                className={`w-full text-left px-4 py-3 rounded-xl mb-2 transition-colors ${
                  chapter.chapterNumber === currentChapter
                    ? "bg-gold-100 text-gold-700 font-medium"
                    : "bg-cream-50 text-warm-700 hover:bg-cream-100"
                }`}
              >
                <div className="text-sm font-medium">
                  Chapter {chapter.chapterNumber}
                </div>
                <div className="text-xs text-warm-500 mt-0.5">
                  {chapter.title}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Center: Book Content */}
        <div className="flex-1 flex flex-col bg-white rounded-3xl shadow-card border border-cream-200 overflow-hidden">
          {/* Header */}
          <div className="p-5 border-b border-cream-200 bg-gradient-to-r from-gold-50 to-cream-50 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowChapters(true)}
                className="lg:hidden w-10 h-10 bg-white rounded-xl flex items-center justify-center hover:bg-cream-100 transition-colors"
              >
                <Menu className="w-5 h-5 text-warm-600" />
              </button>
              <div>
                <h1 className="text-xl font-display font-bold text-warm-900">
                  {currentChapterData?.title || "Loading..."}
                </h1>
                <p className="text-sm text-warm-500">
                  Chapter {currentChapter} • Page {currentPageIndex + 1} of{" "}
                  {totalPagesInChapter}
                </p>
              </div>
            </div>
            <Link
              href="/ask-the-book"
              className="px-4 py-2 bg-gold-100 hover:bg-gold-200 text-gold-700 rounded-xl text-sm font-medium transition-colors flex items-center gap-2"
            >
              <Search className="w-4 h-4" />
              Ask the Book
            </Link>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-8" ref={contentRef}>
            {currentPageData && currentPageData.content ? (
              <div className="max-w-3xl mx-auto">
                <div className="prose prose-lg max-w-none">
                  <div className="text-warm-900 leading-relaxed text-base whitespace-pre-wrap">
                    {highlightContent(currentPageData.content, highlightText)}
                  </div>
                </div>
                {/* Global page number */}
                <div className="mt-8 pt-6 border-t border-cream-200 text-center">
                  <p className="text-sm text-warm-500">
                    Page {globalPageNumber} of {totalGlobalPages} (across all
                    chapters)
                  </p>
                </div>
              </div>
            ) : currentPageData && !currentPageData.content ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <p className="text-warm-500 text-sm">
                    This page has no content.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <Loader2 className="w-8 h-8 text-gold-500 animate-spin mx-auto mb-2" />
                  <p className="text-warm-500 text-sm">
                    {currentChapterData
                      ? `No page ${currentPageIndex + 1} found in this chapter. This chapter has ${totalPagesInChapter} page(s).`
                      : `No chapter ${currentChapter} found. Available chapters: ${book.chapters?.map((c: any) => c.chapterNumber).join(", ") || "none"}`}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Navigation */}
          <div className="p-5 border-t border-cream-200 bg-cream-50 flex items-center justify-between">
            <button
              onClick={goToPrevPage}
              disabled={
                currentPageIndex === 0 &&
                book?.chapters?.findIndex(
                  (c: any) => c.chapterNumber === currentChapter,
                ) === 0
              }
              className="flex items-center gap-2 px-4 py-2 bg-white hover:bg-cream-100 text-warm-700 rounded-xl text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </button>

            <div className="text-sm text-warm-500">
              Page {currentPageIndex + 1} of {totalPagesInChapter} in this
              chapter
            </div>

            <button
              onClick={goToNextPage}
              disabled={
                currentPageIndex === totalPagesInChapter - 1 &&
                book?.chapters?.findIndex(
                  (c: any) => c.chapterNumber === currentChapter,
                ) ===
                  totalChapters - 1
              }
              className="flex items-center gap-2 px-4 py-2 bg-white hover:bg-cream-100 text-warm-700 rounded-xl text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

export default function BookPage() {
  return (
    <Suspense
      fallback={
        <DashboardLayout>
          <div className="flex items-center justify-center h-64">
            <Loader2 className="w-8 h-8 text-gold-500 animate-spin" />
          </div>
        </DashboardLayout>
      }
    >
      <BookContent />
    </Suspense>
  );
}
