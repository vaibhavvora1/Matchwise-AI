# MatchWise AI — Independent Security Review (OWASP Top 10)

**Reviewer Role**: Independent Application Security Auditor
**Scope**: `frontend/`, `backend/`, `admin/client/`, `admin/server/`, Dockerfiles, Nginx config, CI/CD workflows.

## Findings & Remediations

### CRITICAL
1. **Hardcoded Admin Registration Fallback Secrets (`admin/server/src/controllers/auth.controller.js`)** — **FIXED**
   - **Risk**: `validSecrets` included hardcoded strings (`"MATCHWISE_ADMIN_2026"`, `"matchwise_admin_secret_2026"`, `"admin123"`) and skipped secret verification when `existingAdminCount === 0`.
   - **Fix**: Removed all hardcoded secrets; now requires `ADMIN_REGISTER_SECRET` or `ADMIN_SECRET_KEY` from environment variables using `crypto.timingSafeEqual`, and disables public admin registration (`503`) if unconfigured.

2. **Secrets Committed in Historical Git Commits (`backend/.env`, `frontend/.env`)** — **REQUIRES USER ROTATION**
   - **Risk**: Earlier commits (`d79c937`, `c9e2529`, `389d7c4`) tracked `.env` files. Anyone with repository history access could read historical credentials.
   - **Fix**: `.gitignore` and `.dockerignore` exclude `.env*`, and `frontend/dist` is scanned in CI. **Action required**: Rotate `MONGO_URI` password, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `GOOGLE_GENAI_API_KEY`, `RAPID_API_KEY`, and `SMTP_PASS` (Gmail App Password).

### HIGH
3. **Unbounded File Upload & Missing PDF Content Check (`backend/src/routes/ai.routes.js`, `jobMatchRoutes.js`)** — **FIXED**
   - **Risk**: `/api/ai/*` had no `fileSize` limit or `fileFilter` on Multer, allowing memory exhaustion or non-PDF uploads.
   - **Fix**: Enforced 5 MB limit, `application/pdf` / `.pdf` filter, and `%PDF-` magic-byte verification.

4. **Zod v4 Error-Handling Crash (`backend/src/middleware/validate.middleware.js`)** — **FIXED**
   - **Risk**: `result.error.errors` was undefined in Zod v4, causing unhandled `TypeError` (500) on invalid inputs.
   - **Fix**: Updated to `result.error.issues` returning clean `400` validation responses.

### MEDIUM
5. **History IDOR & ReDoS Surface (`backend/src/controllers/history.controller.js`)** — **FIXED**
   - **Fix**: Added `ObjectId.isValid` checks and `escapeRegex` on search queries.
6. **Deactivated User Access Token Window (`backend/src/middleware/auth.middleware.js`)** — **FIXED**
   - **Fix**: Verified `isActive` in `authMiddleware` so deactivated users are immediately blocked.
7. **Admin Proxy Trust & Refresh Rate Limit (`admin/server/src/app.js`, `auth.routes.js`)** — **FIXED**
   - **Fix**: Added `app.set("trust proxy", 1)` and applied `adminLoginLimiter` to `/api/admin/auth/refresh`.
8. **Production Error Details Leakage (`backend/src/app.js`)** — **FIXED**
   - **Fix**: Added `X-Request-Id` correlation and sanitized 500 error messages in production.

### LOW / INFORMATIONAL
9. **Nginx CSP `style-src 'unsafe-inline'` (`frontend/nginx.conf.template`)** — **ACCEPTED**
   - Required by inline React styles and Google Fonts; `script-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'` remain strict.
10. **In-Memory Rate Limiter Store** — **INFORMATIONAL**
    - `express-rate-limit` uses in-memory storage; suitable for single-instance Render deploys. Multi-instance horizontal scaling would require a Redis store.
