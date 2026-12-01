import crypto from "crypto";
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import compression from "compression";
import helmet from "helmet";

import authRouter from "./routes/auth.routes.js";
import userRouter from "./routes/user.routes.js";
import aiRouter from "./routes/ai.routes.js";
import jobMatchRouter from "./routes/jobMatchRoutes.js";
import feedbackRouter from "./routes/feedback.routes.js";
import contactRouter from "./routes/contact.routes.js";

const app = express();

app.set("trust proxy", 1);

// Request ID
app.use((req, res, next) => {
  const requestId = req.get("x-request-id") || crypto.randomUUID();

  req.id = requestId;
  res.setHeader("X-Request-Id", requestId);

  next();
});

// Security and performance middleware
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: {
      policy: "cross-origin",
    },
  }),
);

app.use(compression());

// CORS configuration
const productionClientUrl = "https://matchwise-ai-latest.onrender.com";
const clientUrl =
  process.env.CLIENT_URL ||
  (process.env.NODE_ENV === "production"
    ? productionClientUrl
    : "http://localhost:5173");

const allowedOrigins = [
  clientUrl,
  ...(process.env.NODE_ENV === "production" ? [productionClientUrl] : []),
  ...(process.env.NODE_ENV !== "production"
    ? ["http://localhost:5173", "http://127.0.0.1:5173"]
    : []),
].filter(Boolean);

const isLocalhostOrigin = (origin) =>
  process.env.NODE_ENV !== "production" &&
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin || "");

app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        isLocalhostOrigin(origin)
      ) {
        return callback(null, true);
      }

      return callback(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "x-csrf-token",
      "x-request-id",
    ],
  }),
);

// Body parsing and cookies
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));
app.use(cookieParser());

// Root endpoint
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "MatchWise AI API is running successfully.",
    version: "1.0.0",
    endpoints: {
      health: "/api/health",
      auth: "/api/auth",
      user: "/api/user",
      ai: "/api/ai",
      jobs: "/api/jobs",
      feedback: "/api/feedback",
      contact: "/api/contact",
    },
  });
});

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    status: "ok",
    service: "MatchWise AI API",
    timestamp: new Date().toISOString(),
  });
});

// API routes
app.use("/api/auth", authRouter);
app.use("/api/user", userRouter);
app.use("/api/ai", aiRouter);
app.use("/api/jobs", jobMatchRouter);
app.use("/api/feedback", feedbackRouter);
app.use("/api/contact", contactRouter);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Resource not found: ${req.method} ${req.originalUrl}`,
    code: "NOT_FOUND",
    requestId: req.id,
  });
});

// Centralized error handler
app.use((err, req, res, next) => {
  const isProd = process.env.NODE_ENV === "production";

  console.error("[App Error Handler]", {
    requestId: req.id,
    method: req.method,
    path: req.originalUrl,
    name: err?.name,
    code: err?.code,
    message: err?.message,
  });

  if (res.headersSent) {
    return next(err);
  }

  const status =
    err.statusCode ||
    err.status ||
    (err.name === "MulterError" ? 400 : 500);

  const message =
    status >= 500 && isProd
      ? "Something went wrong."
      : err.message || "Something went wrong.";

  res.status(status).json({
    success: false,
    message,
    code: err.code || "INTERNAL_SERVER_ERROR",
    requestId: req.id,
  });
});

export default app;
