import mongoose, { Schema, Document, Model } from "mongoose";

export interface IEmbedding extends Document {
  _id: mongoose.Types.ObjectId;
  bookId: mongoose.Types.ObjectId;
  chapterNumber: number;
  pageNumber: number;
  text: string; // The original text chunk
  embedding: number[]; // Vector embedding (1536 dimensions for OpenAI text-embedding-3-small)
  metadata: {
    startIndex?: number;
    endIndex?: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const EmbeddingSchema = new Schema<IEmbedding>(
  {
    bookId: {
      type: Schema.Types.ObjectId,
      ref: "Book",
      required: [true, "Book ID is required"],
      index: true,
    },
    chapterNumber: {
      type: Number,
      required: true,
      index: true,
    },
    pageNumber: {
      type: Number,
      required: true,
      index: true,
    },
    text: {
      type: String,
      required: [true, "Text is required"],
    },
    embedding: {
      type: [Number],
      required: [true, "Embedding is required"],
    },
    metadata: {
      startIndex: Number,
      endIndex: Number,
    },
  },
  { timestamps: true }
);

// Compound index for efficient lookups
EmbeddingSchema.index({ bookId: 1, chapterNumber: 1, pageNumber: 1 });

const Embedding: Model<IEmbedding> =
  mongoose.models.Embedding ||
  mongoose.model<IEmbedding>("Embedding", EmbeddingSchema);

export default Embedding;

