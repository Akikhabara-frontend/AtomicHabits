# Atomic AI Habits

A full-stack habit tracking application with gamification features. Build better habits, earn XP, and level up your life!

## 🏗️ Project Structure

```
Atomic-habbits-app/
├── backend/          # Express.js + MongoDB API
│   ├── src/
│   │   ├── config/   # Database & auth configuration
│   │   ├── middleware/ # Auth middleware
│   │   ├── models/   # Mongoose models
│   │   ├── routes/   # API routes
│   │   └── scripts/  # Seed scripts
│   └── package.json
│
├── frontend/         # Next.js 14 + TypeScript + Tailwind
│   ├── src/
│   │   ├── app/      # App router pages
│   │   ├── components/ # Reusable components
│   │   ├── lib/      # API client & context
│   │   └── types/    # TypeScript types
│   └── package.json
│
└── README.md
```

## ✨ Features

- 🔐 JWT-based authentication (Register/Login)
- 📊 Dashboard with habit tracking
- 🎯 Habit library with categories and difficulty levels
- ⚡ XP system and leveling
- 👤 User profile management
- 📚 **Atomic Habits book reader** - Read the full book
- 🤖 **Ask the Book AI** - Chat with AI powered by RAG (Retrieval Augmented Generation)
- 🔍 **Semantic search** - Find relevant passages using AI embeddings
- 🎨 Beautiful warm theme UI with animations
- 📱 Responsive design

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ 
- MongoDB (local or Atlas)
- npm or yarn

### 1. Clone and Setup

```bash
cd Atomic-habbits-app
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in the backend folder:

```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/atomic-ai-habits
JWT_SECRET=your-super-secret-jwt-key-change-this
PORT=5000
FRONTEND_URL=http://localhost:3000
OPENAI_API_KEY=sk-your-openai-api-key-here
```

**Get OpenAI API Key:**
1. Go to https://platform.openai.com/api-keys
2. Create a new API key
3. Add it to your `.env` file (required for RAG/chat features)

Start the backend:

```bash
npm run dev
```

Seed the database with sample habits:

```bash
npx tsx src/scripts/seed.ts
```

**Set up the Book (RAG features):**

1. **Add book content** - Edit `backend/src/scripts/seedBook.ts` and add the full Atomic Habits book content (chapters and pages)

2. **Seed the book:**
```bash
npx tsx src/scripts/seedBook.ts
```

3. **Generate embeddings** (one-time, takes a few minutes):
```bash
npx tsx src/scripts/generateEmbeddings.ts
```

This will create vector embeddings for semantic search. The embeddings are stored in MongoDB and used for RAG-powered chat.

### 3. Frontend Setup

```bash
cd frontend
npm install
```

Create a `.env.local` file in the frontend folder:

```env
# API URL (for production mode)
NEXT_PUBLIC_API_URL=http://localhost:5000/api

# Auth Mode: 'dev' for localStorage (no backend), 'prod' for real API
NEXT_PUBLIC_AUTH=dev
```

**Auth Modes:**
- `NEXT_PUBLIC_AUTH=dev` - Uses localStorage for mock authentication. No backend needed! Great for frontend development.
- `NEXT_PUBLIC_AUTH=prod` (or unset) - Uses real API calls to the backend.

Start the frontend:

```bash
npm run dev
```

### 4. Open the App

Visit [http://localhost:3000](http://localhost:3000) in your browser.

## 📡 API Endpoints

### Auth
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user

### User
- `GET /api/user/profile` - Get user profile (protected)
- `PUT /api/user/profile` - Update profile (protected)
- `POST /api/user/habits` - Add habit to user (protected)
- `DELETE /api/user/habits/:id` - Remove habit (protected)
- `POST /api/user/xp` - Add XP (protected)

### Habits
- `GET /api/habits` - Get all habits
- `GET /api/habits/:id` - Get single habit
- `POST /api/habits` - Create habit (protected)
- `PUT /api/habits/:id` - Update habit (protected)
- `DELETE /api/habits/:id` - Delete habit (protected)

### Book & RAG
- `GET /api/book` - Get book content
- `GET /api/book/chapter/:chapterNumber` - Get specific chapter
- `GET /api/book/chapter/:chapterNumber/page/:pageNumber` - Get specific page
- `POST /api/book/search` - Semantic search in book (protected)
- `POST /api/book/chat` - Chat with book using RAG (protected)

## 🛠️ Tech Stack

### Backend
- Express.js
- MongoDB + Mongoose
- JWT for authentication
- bcryptjs for password hashing
- OpenAI API (for RAG embeddings and chat)
- TypeScript

### Frontend
- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS
- Lucide React (icons)
- Custom components

## 📁 Key Files

| File | Description |
|------|-------------|
| `backend/src/server.ts` | Express server entry point |
| `backend/src/models/User.ts` | User model with habits |
| `backend/src/models/Habit.ts` | Habit model |
| `frontend/src/lib/auth-context.tsx` | Auth state management |
| `frontend/src/lib/api.ts` | API client functions |
| `frontend/src/components/layout/` | Layout components |

## 🎮 Gamification

- **XP System**: Complete habits to earn XP based on difficulty
- **Leveling**: Every 100 XP advances you to the next level
- **Difficulty Rewards**:
  - Easy: 10-15 XP
  - Medium: 20-30 XP
  - Hard: 40-50 XP

## 📝 License

MIT

