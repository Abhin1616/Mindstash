# 🧠 MindStash

## 📘 Description
**MindStash** is a student-first academic platform to simplify access to learning materials.  
Originally built for **Kerala Technological University (KTU)**, it can be adapted to any university by editing a single configuration array.

Students can upload and discover academic resources like **PDFs and images**, categorized by **Program → Branch → Semester**, and filtered or searched via intelligent keyword matching.

Live at: [https://mindstash.vercel.app](https://mindstash.vercel.app)

---

## 🛠️ Tech Stack

- **Frontend**: React, Tailwind CSS, Vite
- **Backend**: Node.js, Express.js
- **Database**: MongoDB + Mongoose
- **Authentication**: JWT, Passport.js, Google OAuth
- **File Storage**: Cloudinary
- **Validation**: Joi
- **AI Integration**: Gemini Pro (Google Generative AI API)

---

## 🚀 Features

| Feature                                      | Status |
|---------------------------------------------|--------|
| 🔑 Email-based Registration & Login         | ✅     |
| 🔐 JWT-based Auth with Role Support          | ✅     |
| 📁 Upload PDFs and Image Notes               | ✅     |
| 🔄 Program → Branch → Semester Filtering     | ✅     |
| 🔍 Smart Search (Title & Description)        | ✅     |
| ⬆️ Upvote System                             | ✅     |
| 🚨 Report Materials with Cooldown            | ✅     |
| 👨‍⚖️ Moderator Handling + Notification        | ✅     |
| 🧠 AI Assistant: summaries, quizzes, flashcards from any note | ✅ |
| 🔒 Rate limiting, helmet, input hardening    | ✅     |
| 🔔 Notification Center for User Feedback     | ✅     |
| 📄 PDF Preview & File Download Support       | ✅     |
| ✨ Easily Forkable for Any University         | ✅     |
| ❌ Ban/Unban Users via Moderator Panel         | ✅     |

---

## 📆 Configurable Architecture

Academic hierarchy is configured in `config/programs.js` like this:

```js
const PROGRAMS = [
  {
    name: "B.Tech",
    branches: [
      { name: "CSE", semesters: 8 },
      { name: "ECE", semesters: 8 },
      { name: "EEE", semesters: 8 },
      { name: "ME", semesters: 8 },
      { name: "CE", semesters: 8 },
      { name: "IT", semesters: 8 }
    ]
  },
  {
    name: "M.Tech",
    branches: [
      { name: "CSE", semesters: 4 },
      { name: "ECE", semesters: 4 },
      { name: "Structural", semesters: 4 },
      { name: "Thermal", semesters: 4 }
    ]
  },
  {
    name: "MBA",
    branches: [
      { name: "General", semesters: 4 }
    ]
  }
];
```

---

## 🤖 AI Study Assistant

Powered by Google Gemini (`@google/generative-ai`, model set via `GEMINI_MODEL`, default `gemini-2.5-flash`).

- **Material-aware:** attach any PDF or image from the platform (or click **Ask AI** on a card) and get a revision **summary**, a **quiz** or **flashcards**, or ask follow-up questions about it.
- **Conversation memory:** the last 10 turns are sent with each request.
- **Server-side prompts:** quick actions use fixed prompt templates, so the client can't inject arbitrary instructions.
- **Cost protection:** JWT-only, banned users blocked, 8 requests/min per user, 2000-character messages, 10 MB file cap.

---

## 🔒 Security

- `helmet` security headers, CORS restricted to the configured client origin
- `express-rate-limit`: global, login/register (brute-force) and AI-specific limits
- Search input is regex-escaped (prevents ReDoS / regex injection); pagination `limit` is capped
- JSON/body size limits, Joi validation on all write endpoints
- JWT in `httpOnly`, `secure`, `SameSite=None` cookies; role-based access for moderators

---

## 🧱 Architecture

```
client/  React + Vite + Tailwind (Vercel)
server/  Express 5 API (controllers / routes / joiSchemas / utils)
         MongoDB (Mongoose) · Cloudinary (files) · Gemini (AI)
```

Run server tests with `cd server && npm test`.

---

## 📦 Local Setup

### 1. Clone the repo

```bash
git clone https://github.com/Abhin1616/MindStash.git
cd MindStash
```

### 2. Backend Setup

```bash
cd server
npm install
```

Create a `.env` file:

```env
PORT=3000
MONGODB_URL=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash        # optional
CLIENT_ORIGIN=http://localhost:5173
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_KEY=...
CLOUDINARY_SECRET=...
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
```

Start the backend:

```bash
npm run dev
```

### 3. Frontend Setup

```bash
cd client
npm install
echo "VITE_API_URL=http://localhost:3000" > .env
npm run dev
```

---

## 🌐 Live Demo

You can try it at: [https://mindstash.vercel.app](https://mindstash.vercel.app)

Login/Register required. Google OAuth supported.

---

## 📅 License

MIT License. Feel free to fork and adapt for your university!

---

## 👋 Author

Made with ❤️ by **Abhin Raj R**

GitHub: [@Abhin1616](https://github.com/Abhin1616)
