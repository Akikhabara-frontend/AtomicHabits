import OpenAI from "openai";
import Embedding from "../models/Embedding.js";
import Book from "../models/Book.js";
import mongoose from "mongoose";

const EMBEDDING_MODEL = "text-embedding-3-small"; // 1536 dimensions, cheaper
const CHAT_MODEL = "gpt-4o-mini"; // Fast and cost-effective

// Lazy initialization of OpenAI client (only when needed)
let openaiClient: OpenAI | null = null;

function getOpenAIClient(): OpenAI {
  if (!openaiClient) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error(
        "OPENAI_API_KEY is not set. Please add it to your .env file to use RAG features."
      );
    }
    openaiClient = new OpenAI({
      apiKey,
    });
  }
  return openaiClient;
}

// Chunk text into smaller pieces for embedding (max ~800 tokens per chunk)
function chunkText(text: string, maxChunkSize: number = 800): string[] {
  const sentences = text.split(/[.!?]+\s+/);
  const chunks: string[] = [];
  let currentChunk = "";

  for (const sentence of sentences) {
    if ((currentChunk + sentence).length > maxChunkSize && currentChunk) {
      chunks.push(currentChunk.trim());
      currentChunk = sentence;
    } else {
      currentChunk += (currentChunk ? ". " : "") + sentence;
    }
  }

  if (currentChunk.trim()) {
    chunks.push(currentChunk.trim());
  }

  return chunks;
}

// Generate embedding for a text chunk
export async function generateEmbedding(text: string): Promise<number[]> {
  try {
    const openai = getOpenAIClient();
    const response = await openai.embeddings.create({
      model: EMBEDDING_MODEL,
      input: text,
    });

    return response.data[0].embedding;
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : "Unknown error";
    console.error("Error generating embedding:", errorMsg);
    throw new Error(`Failed to generate embedding: ${errorMsg}. Please check your OPENAI_API_KEY.`);
  }
}

// Cosine similarity between two vectors
function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error("Vectors must have the same length");
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

// Search for relevant book passages using semantic search
export async function searchBook(
  query: string,
  limit: number = 5
): Promise<
  Array<{
    text: string;
    chapterNumber: number;
    pageNumber: number;
    similarity: number;
    bookId: string;
  }>
> {
  try {
    // Check if embeddings exist
    const embeddingCount = await Embedding.countDocuments({});
    if (embeddingCount === 0) {
      console.warn("No embeddings found in database. Please run generateEmbeddings script first.");
      return [];
    }

    // Generate embedding for the query
    console.log("Generating query embedding...");
    const queryEmbedding = await generateEmbedding(query);
    console.log("Query embedding generated, searching database...");

    // Get all embeddings from the database, but only select necessary fields for performance
    // This reduces memory usage and speeds up the query
    const embeddings = await Embedding.find({})
      .select("text chapterNumber pageNumber embedding bookId")
      .lean(); // Use lean() for faster queries (returns plain JS objects)

    console.log(`Calculating similarity for ${embeddings.length} embeddings...`);

    // Calculate similarity scores - use a more efficient approach
    const similarityScores: Array<{
      text: string;
      chapterNumber: number;
      pageNumber: number;
      similarity: number;
      bookId: string;
    }> = [];

    // Process in batches to avoid blocking
    const batchSize = 100;
    for (let i = 0; i < embeddings.length; i += batchSize) {
      const batch = embeddings.slice(i, i + batchSize);
      for (const emb of batch) {
        const similarity = cosineSimilarity(queryEmbedding, emb.embedding as number[]);
        if (similarity > 0.3) { // Pre-filter to reduce sorting work
          similarityScores.push({
            text: emb.text as string,
            chapterNumber: emb.chapterNumber as number,
            pageNumber: emb.pageNumber as number,
            similarity,
            bookId: (emb.bookId as mongoose.Types.ObjectId).toString(),
          });
        }
      }
    }

    // Sort and take top results
    const results = similarityScores
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, limit);

    console.log(`Search query: "${query}" - Found ${results.length} results (from ${embeddings.length} embeddings)`);
    if (results.length > 0) {
      console.log(`Top similarity: ${(results[0].similarity * 100).toFixed(1)}%`);
    }

    return results;
  } catch (error) {
    console.error("Error searching book:", error);
    throw new Error("Failed to search book");
  }
}

// Generate RAG-based chat response
export async function chatWithBook(
  userMessage: string,
  conversationHistory: Array<{ role: "user" | "assistant"; content: string }> = []
): Promise<{
  response: string;
  sources: Array<{
    text: string;
    chapterNumber: number;
    pageNumber: number;
    similarity: number;
  }>;
}> {
  try {
    // Check if book and embeddings exist
    const bookCount = await Book.countDocuments({});
    const embeddingCount = await Embedding.countDocuments({});
    
    if (bookCount === 0) {
      return {
        response:
          "The book hasn't been added to the database yet. Please run the seedBook script first to add Atomic Habits content.",
        sources: [],
      };
    }
    
    if (embeddingCount === 0) {
      return {
        response:
          "The book content exists but embeddings haven't been generated yet. Please run the generateEmbeddings script to enable semantic search.",
        sources: [],
      };
    }

    // Search for relevant passages
    console.log("Starting semantic search...");
    const relevantPassages = await searchBook(userMessage, 5); // Get more passages for better context
    console.log(`Found ${relevantPassages.length} relevant passages`);

    if (relevantPassages.length === 0) {
      return {
        response:
          "I couldn't find relevant information in Atomic Habits to answer your question. Could you try rephrasing it or asking about a different topic from the book?",
        sources: [],
      };
    }

    // Build context from relevant passages
    const context = relevantPassages
      .map(
        (p, idx) =>
          `[Source ${idx + 1} - Chapter ${p.chapterNumber}, Page ${p.pageNumber}]:\n${p.text}`
      )
      .join("\n\n");

    // Build system prompt
    const systemPrompt = `You are an AI assistant helping users understand "Atomic Habits" by James Clear. 
You MUST only answer questions based on the provided book excerpts. 
If the answer isn't in the provided context, say so.
Always cite which chapter and page your information comes from.
Be helpful, clear, and encouraging, staying true to James Clear's writing style.`;

    // Build messages for chat
    // Filter and map conversation history to ensure only valid fields are included
    const historyMessages = conversationHistory
      .filter((msg) => msg.role === "user" || msg.role === "assistant")
      .map((msg) => ({
        role: msg.role as "user" | "assistant",
        content: msg.content || "",
      }));

    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      { role: "system", content: systemPrompt },
      ...historyMessages,
      {
        role: "user",
        content: `Context from Atomic Habits:\n\n${context}\n\nUser question: ${userMessage}`,
      },
    ];

    // Get chat completion
    let openai: OpenAI;
    try {
      openai = getOpenAIClient();
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Failed to initialize OpenAI client";
      console.error("OpenAI client initialization error:", errorMsg);
      throw new Error(`OpenAI API error: ${errorMsg}. Please check your OPENAI_API_KEY in .env file.`);
    }

    let completion;
    try {
      completion = await openai.chat.completions.create({
        model: CHAT_MODEL,
        messages,
        temperature: 0.7,
        max_tokens: 500,
      });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown OpenAI API error";
      console.error("OpenAI API call error:", errorMsg);
      throw new Error(`OpenAI API call failed: ${errorMsg}. Please check your API key and account balance.`);
    }

    const response = completion.choices[0]?.message?.content || "I couldn't generate a response.";

    return {
      response,
      sources: relevantPassages.map((p) => ({
        text: p.text,
        chapterNumber: p.chapterNumber,
        pageNumber: p.pageNumber,
        similarity: p.similarity,
      })),
    };
  } catch (error) {
    console.error("Error in chatWithBook:", error);
    throw new Error("Failed to generate chat response");
  }
}

// Generate embeddings for all book content (one-time setup)
export async function generateAllEmbeddings(bookId: string): Promise<void> {
  try {
    const book = await Book.findById(bookId);
    if (!book) {
      throw new Error("Book not found");
    }

    console.log(`Generating embeddings for book: ${book.title}`);

    // Delete existing embeddings for this book
    await Embedding.deleteMany({ bookId: new mongoose.Types.ObjectId(bookId) });

    let totalChunks = 0;

    for (const chapter of book.chapters) {
      for (const page of chapter.pages) {
        // Chunk the page content
        const chunks = chunkText(page.content);

        for (let i = 0; i < chunks.length; i++) {
          const chunk = chunks[i];
          const embedding = await generateEmbedding(chunk);

          await Embedding.create({
            bookId: new mongoose.Types.ObjectId(bookId),
            chapterNumber: chapter.chapterNumber,
            pageNumber: page.pageNumber,
            text: chunk,
            embedding,
            metadata: {
              startIndex: i * 800,
              endIndex: (i + 1) * 800,
            },
          });

          totalChunks++;
          console.log(
            `Generated embedding ${totalChunks} for Chapter ${chapter.chapterNumber}, Page ${page.pageNumber}, Chunk ${i + 1}`
          );

          // Rate limiting: wait 100ms between API calls
          await new Promise((resolve) => setTimeout(resolve, 100));
        }
      }
    }

    console.log(`✅ Generated ${totalChunks} embeddings for ${book.title}`);
  } catch (error) {
    console.error("Error generating embeddings:", error);
    throw error;
  }
}

