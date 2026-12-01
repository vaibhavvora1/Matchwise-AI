# MatchWise AI — API Security Audit

## 1. Main Backend API (`backend/src/routes/`)

| Method | Endpoint | Purpose | Auth | Validation | Rate Limit | DB Ops | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/health` | Container health check | Public | None | None | None | OK |
| POST | `/api/auth/register` | User registration + welcome email | Public | Controller checks + email/pw rules | `authRateLimiter` (100/15m) | `User`, `RefreshToken`, `Activity` | OK |
| POST | `/api/auth/login` | User login | Public | Controller checks | `loginRateLimiter` (10/15m) | `User`, `RefreshToken`, `Activity` | OK |
| POST | `/api/auth/refresh` | Rotate refresh/access tokens | Refresh cookie | JWT + DB hash + reuse check | `refreshRateLimiter` (30/15m) | `RefreshToken`, `User` | OK |
| POST | `/api/auth/logout` | Revoke current session | Refresh cookie + CSRF | `csrfMiddleware` | None | `RefreshToken`, `BlacklistedAccessToken` | OK |
| POST | `/api/auth/logout-all` | Revoke all sessions | `authMiddleware` + CSRF | `csrfMiddleware` | None | `RefreshToken`, `BlacklistedAccessToken` | OK |
| GET | `/api/user/profile` | Fetch own profile | `authMiddleware` | `req.user.id` | None | `User` (projected) | OK |
| POST | `/api/user/activity` | Record client activity | `authMiddleware` | `ACTIVITY_EVENT_TYPES` enum | None | `Activity` | OK |
| GET | `/api/user/history` | Paginated own history | `authMiddleware` | Clamped page/limit + escaped regex | None | `AnalysisHistory` (owner-scoped) | Hardened |
| GET | `/api/user/history/:id` | Single history item | `authMiddleware` | `ObjectId.isValid` | None | `AnalysisHistory` (`_id` + `userId`) | Hardened |
| DELETE | `/api/user/history/:id` | Delete own history item | `authMiddleware` | `ObjectId.isValid` | None | `AnalysisHistory` (`_id` + `userId`) | Hardened |
| POST | `/api/ai/interview-report` | Generate interview report | `authMiddleware` | Multer PDF + Zod `analyzeResumeSchema` | `dailyUsageLimiter("career_ai_daily")` | `AppUsage`, `AnalysisHistory`, `Activity` | Hardened |
| POST | `/api/ai/ats-resume` | Generate ATS resume | `authMiddleware` | Multer PDF + Zod `generateResumeSchema` | `dailyUsageLimiter("career_ai_daily")` | `AppUsage`, `AnalysisHistory`, `Activity` | Hardened |
| POST | `/api/jobs/match` | Job match from PDF | `authMiddleware` | Multer PDF + `%PDF-` magic bytes | `jobMatchRateLimiter` + `dailyUsageLimiter` | `AppUsage`, `Activity` | Hardened |
| POST | `/api/jobs/match-text` | Job match from text | `authMiddleware` | String non-empty check | `jobMatchRateLimiter` + `dailyUsageLimiter` | `AppUsage`, `Activity` | OK |
| POST | `/api/feedback` | Submit feedback | `optionalAuthMiddleware` | Rating/type/length + dup hash | `feedbackSubmissionRateLimiter` (6/hr) | `Feedback`, `Activity` | OK |
| GET | `/api/feedback/reviews` | Public approved reviews | Public | Projected safe fields only | None | `Feedback` | OK |
| POST | `/api/contact` | Submit support message | `optionalAuthMiddleware` | Name/email/subject/message + dup hash | `contactRateLimiter` (5/hr) | `ContactMessage`, `Activity` | Added |

## 2. Admin Server API (`admin/server/src/routes/`)

| Method | Endpoint | Purpose | Auth & Authz | Validation | Rate Limit | Status |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/admin/health` | Admin health check | Public | None | `adminApiLimiter` | OK |
| POST | `/api/admin/auth/register` | Admin registration | Env secret required (`timingSafeEqual`) | Username/email/pw/secret | `adminLoginLimiter` (10/15m) | Hardened |
| POST | `/api/admin/auth/login` | Admin login | Public (role=admin enforced) | Email/password | `adminLoginLimiter` (10/15m) | OK |
| POST | `/api/admin/auth/refresh` | Admin token rotation | Refresh cookie | JWT + DB hash | `adminLoginLimiter` (10/15m) | Hardened |
| POST | `/api/admin/auth/logout` | Admin logout | `adminAuth` | Token revocation | `adminApiLimiter` | OK |
| GET | `/api/admin/auth/me` | Current admin profile | `adminAuth` + `requireAdmin` | DB role/isActive check | `adminApiLimiter` | OK |
| GET/PATCH | `/api/admin/users/*` | List/view/status/role users | `adminAuth` + `requireAdmin` | `validateObjectId` + payload checks | `adminApiLimiter` | OK |
| GET/PATCH/DELETE | `/api/admin/feedback/*` | Manage feedback | `adminAuth` + `requireAdmin` | `validateObjectId` | `adminApiLimiter` | OK |
| GET | `/api/admin/dashboard/*` | Stats & overview | `adminAuth` + `requireAdmin` | Query validation | `adminApiLimiter` | OK |
| GET | `/api/admin/activity/*` | Activity & audit logs | `adminAuth` + `requireAdmin` | Pagination/filter validation | `adminApiLimiter` | OK |
