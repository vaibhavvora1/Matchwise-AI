# MatchWise AI — Project Architecture & Cleanup Audit

## 1. Architecture Overview
- **Frontend (`frontend/`)**: React 19, Vite 8, Tailwind CSS v4, React Router v7, Axios (`baseURL: "/api"`, `withCredentials: true`), `react-helmet-async`, Framer Motion, GSAP, Lenis. Served via `nginx-unprivileged` in Docker (`frontend/Dockerfile`, `frontend/nginx.conf.template`), proxying `/api/` to `BACKEND_URL`.
- **Backend (`backend/`)**: Express 5, Mongoose 8 (MongoDB Atlas), JWT (`jsonwebtoken`), bcrypt, Zod v4, Multer, `pdf-parse`, Nodemailer, Google Gemini (`@google/genai`), RapidAPI JSearch. Containerized in `backend/Dockerfile` as non-root `node` user.
- **Admin Panel (`admin/client/` + `admin/server/`)**: Separate React 19 + Vite dashboard and Express 5 + Socket.IO API server sharing the MongoDB database.
- **CI/CD (`.github/workflows/`)**: `ci.yml` (backend, frontend, secret check, Gitleaks, Trivy FS, Hadolint) and `cd.yml` (Docker Hub multi-arch/SBOM build & push, Trivy image scan, Render deploy hooks).

## 2. Files Removed During Cleanup
| File | Reason Safe to Remove |
| --- | --- |
| `backend/src/services/temp.js` | Unused scratch file containing personal resume/contact data; 0 imports across repo. |
| `backend/src/controllers/jobMatchController.js` | Dead controller; `jobMatchRoutes.js` implements `/match` and `/match-text` inline; 0 imports. |
| `backend/src/models/interviewReport.model.js` | Unused Mongoose model; reports are stored in `AnalysisHistory`; 0 imports. |
| `zod-to-json-schema` (`backend/` & `frontend/`) | Unused npm package; `ai.service.js` uses Zod v4 native `z.toJSONSchema()`. |

## 3. Broken Functionality Discovered & Fixed
1. **Contact Form Fake Submission (`frontend/src/features/ai/pages/Contact.jsx`)**:
   - Previously used `setTimeout(..., 800)` to simulate success without calling any backend API or saving to MongoDB.
   - **Fix**: Created `ContactMessage` model, `contact.controller.js`, `contact.routes.js` (`POST /api/contact`), `frontend/src/services/contact.api.js`, and wired `Contact.jsx` to persist submissions to MongoDB.
2. **Zod v4 Validation Middleware Crash (`backend/src/middleware/validate.middleware.js`)**:
   - Previously read `result.error.errors` (Zod v3 API), which is `undefined` in Zod v4 (`result.error.issues`), throwing `TypeError` (HTTP 500) on invalid AI requests.
   - **Fix**: Updated to `result.error.issues` so invalid payloads cleanly return `400 Bad Request`.
3. **Non-Awaited Analysis History Persistence (`backend/src/controllers/ai.controller.js`)**:
   - `saveAnalysisHistory` was fire-and-forget; DB failures were silently ignored.
   - **Fix**: Awaited `saveAnalysisHistory` and returned `historySaved` status in the response.
4. **Backend CI `test` Script Missing (`backend/package.json`)**:
   - `npm test` previously exited with code 1 (`no test specified`), which would fail CI.
   - **Fix**: Configured `"test": "node --test tests/*.test.js"`.

## 4. Important Code Improvements
- Hardened `admin/server/src/controllers/auth.controller.js` by removing hardcoded fallback admin registration secrets (`admin123`, `MATCHWISE_ADMIN_2026`, `matchwise_admin_secret_2026`).
- Added PDF MIME/extension `fileFilter`, 5 MB size limits, and `%PDF-` magic-byte checks to resume upload routes.
- Added `ObjectId` validation and regex escaping in `history.controller.js`.
- Added `X-Request-Id` correlation and production error sanitization in `backend/src/app.js`.
- Added automated welcome email delivery on registration in `backend/src/services/email.service.js`.
