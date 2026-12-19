import dns from "node:dns";
import express from "express";
import dotenv from "dotenv";
import mongoose from "mongoose";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import multer from "multer";
import passport from "passport";
import RULES from "./config/rules.js";
import routes from "./routes/index.js";
import { storage } from "./cloudinary/index.js";
import PROGRAMS from "./config/programs.js";
import { globalLimiter } from "./utils/rateLimiters.js";
import backfillSubjectKeys from "./utils/backfillSubjects.js";
import { resolveOrphanReports } from "./utils/resolveReports.js";
import MAX_MATERIAL_FILE_SIZE from "./config/materialFileSize.js";


// Load env variables
if (process.env.NODE_ENV !== "production") {
    dotenv.config();
}
// Some networks/ISPs block the DNS SRV lookup that mongodb+srv:// needs (ECONNREFUSED querySrv).
// Set DNS_SERVERS=8.8.8.8,1.1.1.1 in .env to work around it.
if (process.env.DNS_SERVERS) {
    dns.setServers(process.env.DNS_SERVERS.split(",").map((s) => s.trim()));
}
import "./googleAuth/index.js";
import completeProfileRoutes from "./routes/completeProfileRoutes.js";



const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URL = process.env.MONGODB_URL;

// Middleware
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));

// localhost is only allowed outside production
const allowedOrigins = [
    process.env.CLIENT_ORIGIN,
    process.env.NODE_ENV !== "production" ? "http://localhost:5173" : null,
].filter(Boolean);

app.use(cors({
    origin: allowedOrigins,
    credentials: true
}))
// The login cookie is SameSite=None, so another website could make a visitor's browser submit a
// form to this API. Browsers always send an Origin header on such requests; refuse unknown ones.
app.use((req, res, next) => {
    if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") return next();
    const origin = req.headers.origin;
    if (origin && !allowedOrigins.includes(origin)) return res.status(403).json({ error: "Request not allowed from this site" });
    next();
});
app.set("trust proxy", 1);

app.use(cookieParser());
app.use(passport.initialize());

// Multer config (shared globally)
const upload = multer({
    storage,
    limits: { fileSize: MAX_MATERIAL_FILE_SIZE },
});
app.use((req, res, next) => {
    req.upload = upload;
    next();
});
// Routes
app.get("/rules", (req, res) => {
    res.status(200).json(RULES);
})
app.get("/programs", (req, res) => {
    res.status(200).json(PROGRAMS);
})

// Reports the database state too, so an uptime monitor notices a lost connection.
app.get("/health", (req, res) => {
    const dbUp = mongoose.connection.readyState === 1;
    res.status(dbUp ? 200 : 503).json({ status: dbUp ? "ok" : "degraded", db: dbUp ? "connected" : "disconnected" });
});

app.use(globalLimiter);
app.use(completeProfileRoutes);
app.use(routes);

// Unknown routes
app.use((req, res) => {
    res.status(404).json({ error: "Not found" });
});

// Error Handler
app.use((err, req, res, next) => {
    if (err.message?.includes("Unexpected field")) {
        return res.status(400).json({ error: "File upload failed", message: "Multiple files not allowed." });
    }
    if (err?.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({
            error: 'File too large',
            message: `Max allowed size: ${MAX_MATERIAL_FILE_SIZE / (1024 * 1024)}MB`
        });
    }

    if (err.name === "MulterError") {
        return res.status(400).json({ error: "File upload failed", message: err.message });
    }
    if (typeof err.message === "string" && err.message.startsWith("Unsupported file type")) {
        return res.status(400).json({ error: "File upload failed", message: "Only pdf/image files allowed." });
    }

    if (err?.name === "ValidationError") {
        const first = Object.values(err.errors || {})[0];
        return res.status(400).json({ error: first?.message || "Invalid data" });
    }
    if (err?.name === "CastError") {
        return res.status(400).json({ error: "Invalid ID" });
    }

    console.error("Unhandled Error:", err.stack || err.message);
    res.status(500).json({ error: "Internal Server Error" });
});

// Connect DB & start server
mongoose
    .connect(MONGODB_URL)
    .then(async () => {
        console.log("✅ MongoDB connected");
        try {
            const fixed = await backfillSubjectKeys();
            if (fixed) console.log(`Updated subject keys on ${fixed} older uploads`);
        } catch (err) {
            console.error("Subject key backfill failed (safe to ignore, retried on next start):", err.message);
        }
        try {
            const closed = await resolveOrphanReports();
            if (closed) console.log(`Closed ${closed} pending reports whose note was already deleted`);
        } catch (err) {
            console.error("Orphan report cleanup failed (safe to ignore, retried on next start):", err.message);
        }
        app.listen(PORT, () => console.log(`🚀 Server running at PORT ${PORT}`));
    })
    .catch((err) => {
        console.log("❌ MongoDB connection error:", err);
    });

process.on("uncaughtException", (err) => {
    console.error("Uncaught Exception:", err);
});

process.on("unhandledRejection", (err) => {
    console.error("Unhandled Rejection:", err);
});
