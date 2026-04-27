import mongoose, { Schema, Document, Model } from "mongoose";

export interface IBook extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  author: string;
  chapters: {
    chapterNumber: number;
    title: string;
    pages: {
      pageNumber: number;
      content: string;
    }[];
  }[];
  createdAt: Date;
  updatedAt: Date;
}

const BookSchema = new Schema<IBook>(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      default: "Atomic Habits",
    },
    author: {
      type: String,
      required: [true, "Author is required"],
      default: "James Clear",
    },
    chapters: [
      {
        chapterNumber: {
          type: Number,
          required: true,
        },
        title: {
          type: String,
          required: true,
        },
        pages: [
          {
            pageNumber: {
              type: Number,
              required: true,
            },
            content: {
              type: String,
              required: true,
            },
          },
        ],
      },
    ],
  },
  { timestamps: true }
);

// Index for quick chapter/page lookups
BookSchema.index({ "chapters.chapterNumber": 1, "chapters.pages.pageNumber": 1 });

const Book: Model<IBook> =
  mongoose.models.Book || mongoose.model<IBook>("Book", BookSchema);

export default Book;

