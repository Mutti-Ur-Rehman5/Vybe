import express from "express";
import dotenv from "dotenv";
import connectDb from "./config/db.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import authRouter from "./routes/auth.routes.js";
import userRouter from "./routes/user.routes.js";
import postRouter from "./routes/post.routes.js";
import loopRouter from "./routes/loop.routes.js";
import storyRouter from "./routes/story.routes.js";
import messageRouter from "./routes/message.routes.js"
import otpRouter from "./routes/otp.routes.js"
import kidsRouter from "./routes/kids.routes.js";
import adminRouter from "./routes/admin.routes.js";
import adminAuthRouter from "./routes/adminAuth.routes.js";
import adminManagementRouter from "./routes/adminManagement.routes.js";
import adultRouter from "./routes/adult.routes.js";
import parentRouter from "./routes/parent.routes.js";
import { app, server } from "./socket.js";
import { validateEnv, getClientOrigins, isProduction } from "./config/env.js";
import rateLimit from "./middlewares/rateLimit.js";

dotenv.config();
validateEnv();

const port = process.env.PORT || 5000;
const clientOrigins = getClientOrigins();

// Behind Render/Railway/any reverse proxy the client IP is in X-Forwarded-For.
if (process.env.TRUST_PROXY !== "false") {
    app.set("trust proxy", 1);
}

// Security headers. CSP is intentionally permissive only for the media host we actually use.
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", "data:", "https://res.cloudinary.com"],
            mediaSrc: ["'self'", "https://res.cloudinary.com"],
            connectSrc: ["'self'", ...clientOrigins, ...(isProduction() ? [] : ["ws://localhost:5173", "http://localhost:5173"])],
            objectSrc: ["'none'"],
            frameAncestors: ["'none'"],
            baseUri: ["'self'"],
            formAction: ["'self'"],
            upgradeInsecureRequests: isProduction() ? [] : null
        }
    },
    crossOriginResourcePolicy: { policy: "cross-origin" },
    referrerPolicy: { policy: "no-referrer" }
}));

app.use(cors({
    origin: (origin, callback) => {
        // Same-origin/server-to-server requests have no Origin header.
        if (!origin || clientOrigins.includes(origin)) return callback(null, true);
        return callback(new Error("Origin not allowed by CORS"));
    },
    credentials: true
}));

app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

// Coarse per-IP protection for the whole API. Individual auth routes have stricter limits.
app.use("/api", rateLimit({ windowMs: 15 * 60 * 1000, max: 1200, bucket: "api-ip" }));

// Health check - lightweight, no auth, no DB/external calls (Render free-tier keep-alive)
app.get("/api/health", (req, res) => {
    res.status(200).json({
        status: "ok",
        uptime: process.uptime(),
        timestamp: new Date().toISOString()
    });
});

// Routes
app.use("/api/auth", authRouter);
app.use("/api/user", userRouter);
app.use("/api/post", postRouter);
app.use("/api/loop", loopRouter);
app.use("/api/story", storyRouter);
app.use("/api/message", messageRouter);
app.use("/api/otp", otpRouter);
app.use("/api/kids", kidsRouter);
app.use("/api/admin", adminRouter);
app.use("/api/admin/auth", adminAuthRouter);
app.use("/api/admin/mgmt", adminManagementRouter);
app.use("/api/adult", adultRouter);
app.use("/api/parent", parentRouter);

// 404 for unknown API routes. Never return HTML/SPA content from the API.
app.use("/api", (req, res) => {
    res.status(404).json({ message: "Not found" });
});

// Central error handler: log details server-side, return a safe message to the client.
app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);

    if (err && err.type === "entity.too.large") {
        return res.status(413).json({ message: "Request body is too large" });
    }

    if (err && err.name === "MulterError") {
        const status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
        return res.status(status).json({ message: err.code === "LIMIT_FILE_SIZE" ? "File is too large" : "Invalid upload" });
    }

    if (err && /CORS/i.test(err.message || "")) {
        return res.status(403).json({ message: "Origin not allowed" });
    }

    console.error("[error]", err && (err.stack || err.message || err));
    const status = Number(err && (err.status || err.statusCode)) || 500;
    return res.status(status).json({
        message: status >= 500 ? "Internal server error" : (err.message || "Request failed")
    });
});

connectDb()
    .then(() => {
        console.log("MongoDB connected");
        server.listen(port, () => {
            console.log(`Server running on port ${port}`);
        });
    })
    .catch((err) => {
        console.error("DB connection failed:", err && err.message);
        process.exit(1);
    });
