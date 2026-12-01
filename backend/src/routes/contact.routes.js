import { Router } from "express";
import rateLimit from "express-rate-limit";
import { createContactController } from "../controllers/contact.controller.js";
import { optionalAuthMiddleware } from "../middleware/auth.middleware.js";

const contactRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many support messages from this IP. Please try again later.",
    code: "RATE_LIMIT_EXCEEDED",
  },
});

const contactRouter = Router();

contactRouter.post(
  "/",
  contactRateLimiter,
  optionalAuthMiddleware,
  createContactController,
);

export default contactRouter;
