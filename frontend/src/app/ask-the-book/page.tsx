"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Send,
  BookOpen,
  Loader2,
  MessageSquare,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { useAuth } from "@/lib/auth-context";
import { bookApi } from "@/lib/api";
import Link from "next/link";

const CHAT_HISTORY_KEY = "atomic-habits-chat-history";

interface Message {
  role: "user" | "assistant";
  content: string;
  sources?: Array<{
    text: string;
    chapterNumber: number;
    pageNumber: number;
    similarity: number;
  }>;
}

export default function AskTheBookPage() {
  const { token } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load chat history from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(CHAT_HISTORY_KEY);
      if (saved) {
        const parsedMessages = JSON.parse(saved);
        if (Array.isArray(parsedMessages) && parsedMessages.length > 0) {
          setMessages(parsedMessages);
        }
      }
    } catch (error) {
      console.error("Failed to load chat history:", error);
    }
  }, []);

  // Save chat history to localStorage whenever messages change
  useEffect(() => {
    if (messages.length > 0) {
      try {
        localStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(messages));
      } catch (error) {
        console.error("Failed to save chat history:", error);
      }
    }
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || !token) return;

    const userMessage = input.trim();
    setInput("");
    setIsLoading(true);

    // Add user message
    const newUserMessage: Message = { role: "user", content: userMessage };
    const updatedMessages = [...messages, newUserMessage];
    setMessages(updatedMessages);

    // Save immediately to localStorage
    try {
      localStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(updatedMessages));
    } catch (error) {
      console.error("Failed to save chat history:", error);
    }

    try {
      const response = await bookApi.chat(token, userMessage, messages);

      // Add assistant response
      const assistantMessage: Message = {
        role: "assistant",
        content: response.response,
        sources: response.sources,
      };
      const finalMessages = [...updatedMessages, assistantMessage];
      setMessages(finalMessages);

      // Save to localStorage
      try {
        localStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(finalMessages));
      } catch (error) {
        console.error("Failed to save chat history:", error);
      }
    } catch (error) {
      console.error("Chat error:", error);
      // Get more specific error message
      const errorMsg = error instanceof Error 
        ? error.message 
        : "Sorry, I couldn't process your question. Please check the backend logs for more details.";
      
      const errorMessage: Message = {
        role: "assistant",
        content: `Error: ${errorMsg}. Please make sure the backend is running and OpenAI API key is configured in the backend .env file.`,
      };
      const finalMessages = [...updatedMessages, errorMessage];
      setMessages(finalMessages);

      // Save error message to localStorage too
      try {
        localStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(finalMessages));
      } catch (error) {
        console.error("Failed to save chat history:", error);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearChat = () => {
    if (confirm("Are you sure you want to clear the chat history?")) {
      setMessages([]);
      try {
        localStorage.removeItem(CHAT_HISTORY_KEY);
      } catch (error) {
        console.error("Failed to clear chat history:", error);
      }
    }
  };

  return (
    <DashboardLayout>
      <div className="flex h-[calc(100vh-5rem)] gap-5 animate-fade-in">
        {/* Left: Chat Interface */}
        <div className="flex-1 flex flex-col bg-white rounded-3xl shadow-card border border-cream-200 overflow-hidden">
          {/* Header */}
          <div className="p-5 border-b border-cream-200 bg-gradient-to-r from-gold-50 to-cream-50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gold-100 rounded-xl flex items-center justify-center">
                  <BookOpen className="w-6 h-6 text-gold-600" />
                </div>
                <div>
                  <h1 className="text-xl font-display font-bold text-warm-900">
                    Ask the Book
                  </h1>
                  <p className="text-sm text-warm-500">
                    Chat with Atomic Habits by James Clear
                  </p>
                </div>
              </div>
              {messages.length > 0 && (
                <button
                  onClick={handleClearChat}
                  className="px-4 py-2 text-sm text-warm-600 hover:text-warm-900 hover:bg-cream-100 rounded-xl transition-colors"
                  title="Clear chat history"
                >
                  Clear Chat
                </button>
              )}
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <div className="w-20 h-20 bg-cream-100 rounded-2xl flex items-center justify-center mb-4">
                  <Sparkles className="w-10 h-10 text-gold-500" />
                </div>
                <h3 className="text-lg font-display font-semibold text-warm-900 mb-2">
                  Start a conversation
                </h3>
                <p className="text-warm-500 max-w-md">
                  Ask me anything about Atomic Habits! I&apos;ll answer based on
                  the book content.
                </p>
                <div className="mt-6 space-y-2">
                  <p className="text-sm font-medium text-warm-700">
                    Try asking:
                  </p>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {[
                      "What are the 4 laws of behavior change?",
                      "How do I build better habits?",
                      "What is habit stacking?",
                      "How do I break bad habits?",
                    ].map((suggestion) => (
                      <button
                        key={suggestion}
                        onClick={() => setInput(suggestion)}
                        className="px-4 py-2 bg-cream-100 hover:bg-cream-200 text-warm-700 rounded-xl text-sm transition-colors"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <>
                {messages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex gap-3 ${
                      msg.role === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    {msg.role === "assistant" && (
                      <div className="w-8 h-8 bg-gold-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <BookOpen className="w-4 h-4 text-gold-600" />
                      </div>
                    )}
                    <div
                      className={`max-w-[75%] rounded-2xl p-4 ${
                        msg.role === "user"
                          ? "bg-gold-500 text-white"
                          : "bg-cream-50 text-warm-900"
                      }`}
                    >
                      <p className="whitespace-pre-wrap text-sm leading-relaxed">
                        {msg.content}
                      </p>

                      {/* Sources */}
                      {msg.sources && msg.sources.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-cream-200">
                          <p className="text-xs font-medium text-warm-500 mb-2">
                            Sources:
                          </p>
                          <div className="space-y-1">
                            {msg.sources.map((source, sIdx) => {
                              // Use a more substantial snippet for better matching (first 100 chars)
                              // Also clean up the text to remove extra whitespace
                              const snippet = source.text
                                .substring(0, 100)
                                .trim()
                                .replace(/\s+/g, " "); // Normalize whitespace
                              const highlightParam = encodeURIComponent(snippet);
                              return (
                                <Link
                                  key={sIdx}
                                  href={`/book?chapter=${source.chapterNumber}&page=${source.pageNumber}&highlight=${highlightParam}`}
                                  className="flex items-center gap-2 text-xs text-gold-600 hover:text-gold-700 hover:underline"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  Chapter {source.chapterNumber}, Page{" "}
                                  {source.pageNumber}
                                  <span className="text-warm-400">
                                    ({Math.round(source.similarity * 100)}% match)
                                  </span>
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                    {msg.role === "user" && (
                      <div className="w-8 h-8 bg-gold-500 rounded-full flex items-center justify-center flex-shrink-0 text-white text-sm font-semibold">
                        You
                      </div>
                    )}
                  </div>
                ))}
                {isLoading && (
                  <div className="flex gap-3 justify-start">
                    <div className="w-8 h-8 bg-gold-100 rounded-full flex items-center justify-center">
                      <BookOpen className="w-4 h-4 text-gold-600" />
                    </div>
                    <div className="bg-cream-50 rounded-2xl p-4">
                      <Loader2 className="w-5 h-5 text-gold-500 animate-spin" />
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={handleSend}
            className="p-5 border-t border-cream-200 bg-cream-50"
          >
            <div className="flex gap-3">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask a question about Atomic Habits..."
                className="flex-1 px-4 py-3 bg-white border border-cream-300 rounded-2xl text-warm-900 placeholder-warm-400 focus:outline-none focus:border-gold-400 focus:ring-2 focus:ring-gold-400/20"
                disabled={isLoading}
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                className="px-6 py-3 bg-gold-500 hover:bg-gold-600 text-white rounded-2xl font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Send className="w-5 h-5" />
                )}
                Send
              </button>
            </div>
          </form>
        </div>

        {/* Right: Info Panel */}
        <div className="w-80 space-y-5">
          <div className="bg-white rounded-3xl p-5 shadow-card border border-cream-200">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-gold-100 rounded-xl flex items-center justify-center">
                <MessageSquare className="w-5 h-5 text-gold-600" />
              </div>
              <h3 className="font-display font-semibold text-warm-900">
                How it works
              </h3>
            </div>
            <div className="space-y-3 text-sm text-warm-600">
              <p>
                Ask questions about Atomic Habits and I&apos;ll answer based
                solely on the book content using AI-powered semantic search.
              </p>
              <p>
                Each response includes source citations so you can read the
                original passages.
              </p>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-5 shadow-card border border-cream-200">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-cream-100 rounded-xl flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-warm-600" />
              </div>
              <h3 className="font-display font-semibold text-warm-900">
                Read the Book
              </h3>
            </div>
            <Link
              href="/book"
              className="block w-full px-4 py-3 bg-cream-100 hover:bg-cream-200 text-warm-700 rounded-xl text-sm font-medium transition-colors text-center"
            >
              Open Book Reader →
            </Link>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

