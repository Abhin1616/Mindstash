# MindStash

**A study-material sharing platform for university students, with an AI study assistant.**
Upload notes, previous-year papers and syllabi, find them by program, branch, semester and subject, and turn any note into a summary, a quiz or flashcards.

[**Live demo**](https://mindstash.vercel.app) · [Features](#features) · [How it works](#how-it-works) · [Run it locally](#run-it-locally)

> **Hosted on free plans.** The server sleeps when idle, so the first load after a quiet period can take up to a minute. The app shows a "Starting the server" screen while it wakes up.

![Browse notes with filters](docs/screenshots/browse.png)

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/note.png" alt="A note with the AI study tools"></td>
    <td width="50%"><img src="docs/screenshots/upload.png" alt="Upload page with live card preview"></td>
  </tr>
</table>

Built for **Kerala Technological University (KTU)** students. The academic structure lives in one config file, so it can be adapted to any university.

---

## Features

**Find and share notes**
- Upload PDFs and images, tagged by program, branch, semester, subject and type (notes, previous-year papers, syllabus, assignments).
- Browse with filters, search (title, description, subject and optional course code) and sort by newest or most upvoted.
- Notes are grouped by full subject name. A subject appears in filters once at least two notes share it, so typos never become sections.
- Upvote, save to "My stash", preview PDFs in the page, download, share a public link.

**AI study tools**
- Summary, quiz and flashcards for any note, plus follow-up questions in a chat that remembers the conversation.
- Answers are cached per note, so repeat requests are instant and cost nothing.

**Community and moderation**
- Report a note with the community rules it breaks. Moderators review reports, remove notes and ban users.
- Every outcome notifies the people involved, and reporters can follow their reports under "My reports".

**Accounts and security**
- Email and password sign-up, or Google sign-in. JWT in an `httpOnly` cookie.
- Role-based access, rate limiting, input validation and security headers.

---

## How it works

### AI assistant (Google Gemini)
- **Shared cache.** Summaries, quizzes and flashcards are stored in MongoDB per note and mode (`AiCache`) with a 30-day TTL. The cache is invalidated if the note's file changes.
- **Daily quota, enforced atomically.** Each user gets 15 AI requests a day (`AI_DAILY_LIMIT`). The quota is reserved with a single conditional `findOneAndUpdate` backed by a unique index, so two simultaneous requests cannot both take the last slot. The request is refunded if Gemini fails.
- **Resilience.** If the main model is overloaded or retired (503, 429, 404), the request is retried once on a fallback model. Errors are classified by HTTP status, not by message text. Answers from the fallback model are not cached.
- **Memory protection.** A file-based request downloads and encodes the note's file, which is costly on a small server. At most three run at once, a few more wait briefly, and the rest get a "busy" reply.
- **Safe prompts.** Quick actions use fixed server-side prompt templates, so the client cannot inject instructions. Messages, history and file size are capped.

### Reports and moderation
- A user can report a note once, with a 3-minute cooldown between reports, and cannot report their own note.
- A snapshot of the note is saved with each report, so the report stays readable after the note is deleted.
- A report is `pending`, `accepted`, `rejected` or `resolved`. When a moderator removes a note, its pending reports are accepted and the reporters are notified. When the uploader deletes it, they become `resolved`.
- Moderator and ban checks read the database on every request, not the login token. A demoted or banned moderator loses access immediately.

### Subjects
- A subject is always the full name (for example "Database Management Systems"). Abbreviations like "DBMS" are rejected, because the same code or acronym means different things at different universities.
- Notes are grouped by a normalised key (lower-cased, whitespace collapsed), so "Data Structures" and "data  structures" are one subject.
- The optional course code is display and search only. It never affects grouping.

### Reliability on a free tier
- The frontend detects a sleeping or unreachable backend and shows a waiting screen instead of errors. It never logs a user out because the server is down.
- `/health` reports the database state, so an uptime monitor can tell the difference.
- Browse, subject and statistics queries run as MongoDB aggregations with indexes on the common filters.

---

## Tech stack

| Area | Technology |
| --- | --- |
| Frontend | React 18, Vite, Tailwind CSS, React Router |
| Backend | Node.js, Express 5 |
| Database | MongoDB Atlas, Mongoose |
| Auth | JWT (`httpOnly` cookie), Passport.js, Google OAuth |
| File storage | Cloudinary |
| Validation | Joi |
| AI | Google Gemini (`@google/generative-ai`), default model `gemini-2.5-flash` |
| Hosting | Vercel (frontend), Render (API) |

---

## Project structure

```
client/                React app (Vite + Tailwind)
  src/pages            Browse, note page, upload, AI chat, moderation, profile
  src/components       Cards, filters, modals, subject input, status badges
  src/context          AI conversation state
server/                Express API
  controllers/         Request handlers
  routes/              Route definitions and middleware order
  models/              Mongoose models (Material, Report, User, AiCache, AiUsage...)
  joiSchemas/          Request validation
  utils/               Quotas, rate limiters, subject rules, report resolution, Gemini helpers
  config/programs.js   Programs, branches and semesters
  test/                Unit tests (node:test)
  scripts/             atlasCheck.js, a query check against a real database
```

### Adapting it to another university
Edit `server/config/programs.js`:

```js
const PROGRAMS = [
  {
    name: "B.Tech",
    branches: [
      { name: "CSE", semesters: 8 },
      { name: "ECE", semesters: 8 }
    ]
  },
  { name: "MBA", branches: [{ name: "General", semesters: 4 }] }
];
```

---

## Run it locally

You need Node.js 18 or newer, a MongoDB database, and accounts for Cloudinary, Google Cloud (OAuth) and Google AI Studio (Gemini).

```bash
git clone https://github.com/Abhin1616/Mindstash.git
cd Mindstash
```

**Backend**

```bash
cd server
npm install
```

Create `server/.env`:

```env
PORT=3000
MONGODB_URL=your_mongodb_connection_string
JWT_SECRET=a_long_random_string
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173
GEMINI_API_KEY=your_gemini_api_key
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_KEY=...
CLOUDINARY_SECRET=...
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_CALLBACK_URL=http://localhost:3000/auth/google/callback

# Optional
GEMINI_MODEL=gemini-2.5-flash
GEMINI_FALLBACK_MODEL=gemini-2.5-flash-lite
AI_DAILY_LIMIT=15
AI_MAX_CONCURRENT_FILES=3
DNS_SERVERS=8.8.8.8,1.1.1.1
```

```bash
npm run dev
```

**Frontend**

```bash
cd client
npm install
echo "VITE_API_URL=http://localhost:3000" > .env
npm run dev
```

Never commit `.env` files.

### Tests

```bash
cd server
npm test                          # unit tests
node scripts/atlasCheck.js        # runs the real queries against the database in MONGODB_URL (read-only)
```

---

## Author

Built by **Abhin Raj R** · [GitHub](https://github.com/Abhin1616) · abhinraj2003@gmail.com

## License

MIT. Fork it and adapt it for your university.
