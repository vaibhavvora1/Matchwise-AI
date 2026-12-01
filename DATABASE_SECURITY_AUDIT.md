# MatchWise AI — Database Security & Persistence Audit

## 1. Database Architecture
- **Database Engine**: MongoDB (Atlas) via Mongoose 8.x (`backend/src/config/db.js`, `admin/server/src/config/db.js`).
- **Note on RLS**: MongoDB does not use PostgreSQL-style Row-Level Security (RLS). Instead, tenant/user isolation is enforced via **server-side ownership-scoped queries** (`{ _id: id, userId: req.user.id }`), **JWT-derived user IDs** (never trusting client-supplied `userId`), and **field projections** excluding sensitive fields (`-password`, `-reportData` in list views).

## 2. Persistence Issues Found & Fixed
1. **Contact Form**: Previously had no MongoDB model or endpoint (`setTimeout` fake success in `Contact.jsx`). Added `ContactMessage` model (`backend/src/models/contactMessage.model.js`) and `POST /api/contact`.
2. **Analysis History**: `saveAnalysisHistory` in `ai.controller.js` was not awaited. Now awaited so persistence is verified before returning `200`, with `historySaved` returned in the response.
3. **Database Name Mismatch Diagnostic**: `backend/src/config/db.js` now logs `host` and `db` name on startup and warns if connected to the default `test` database (missing `/<dbname>` in `MONGO_URI`).

## 3. Ownership Controls & Validation
- `AnalysisHistory` queries in `history.controller.js` validate `mongoose.Types.ObjectId.isValid(id)` and always filter by `{ _id: id, userId: req.user.id }`.
- `User` profile queries in `user.controller.js` only query `req.user.id` and explicitly project safe fields.
- `Feedback` and `ContactMessage` derive `userId` exclusively from `req.user?.id` (never from `req.body`).
- `authMiddleware` now queries `User.findById(decoded.id).select("_id isActive")` so deactivated users are immediately blocked (`403 ACCOUNT_DISABLED`).

## 4. Indexes & Query Optimization
- `User`: unique indexes on `username` and `email`.
- `AnalysisHistory`: compound indexes `{ userId: 1, createdAt: -1 }`, `{ userId: 1, type: 1, createdAt: -1 }`, and text index `{ userId: 1, resumeName: "text", jobTitle: "text", company: "text" }`.
- `ContactMessage`: `{ email: 1, messageHash: 1, createdAt: -1 }` for fast duplicate detection.
- `AppUsage`, `RefreshToken`, `BlacklistedAccessToken`: TTL indexes on `expiresAt` (`expireAfterSeconds: 0`).

## 5. Storage Security
- Uploaded resume PDFs are processed in-memory (`multer.memoryStorage()`, 5 MB max limit) and are **not** written to public disk or public cloud buckets.
- Only `application/pdf` files with valid `%PDF-` magic bytes are accepted for parsing.
