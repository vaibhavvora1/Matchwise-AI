# MatchWise AI — Environment Setup & Secret Rotation Guide

> Never commit `.env` files. Only `.env.example` files with placeholder values belong in Git.

## 1. Backend (`backend/.env`)

### Required Variables
- `PORT`: Server port (default `3000`).
- `NODE_ENV`: `development` locally, `production` on Render.
- `MONGO_URI`: MongoDB Atlas connection string **with explicit database name**, e.g.:
  `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/genai?retryWrites=true&w=majority`
- `JWT_ACCESS_SECRET`: Random 48+ byte hex string.
- `JWT_REFRESH_SECRET`: Different random 48+ byte hex string.
- `ACCESS_TOKEN_EXPIRY`: `15m` (15m–45m enforced).
- `REFRESH_TOKEN_EXPIRY`: `7d` (7d–30d enforced).
- `BCRYPT_SALT_ROUNDS`: `12` in production (`10` minimum).
- `CLIENT_URL`: `http://localhost:5173` locally; `https://matchwise-ai-latest.onrender.com` in production.
- `COOKIE_SECURE`: `false` locally (HTTP); `true` in production (HTTPS).
- `GOOGLE_GENAI_API_KEY`: Google Gemini API key.
- `RAPID_API_KEY`: RapidAPI JSearch key.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_SECURE`, `SMTP_FROM_EMAIL`: SMTP settings for welcome emails and feedback notifications.
- `FEEDBACK_RECEIVER_EMAIL`: Destination inbox for feedback notifications.

## 2. Frontend (`frontend/.env`)
- No secrets or API keys may ever use `VITE_*` prefixes.
- `VITE_API_URL` is **not needed** (the frontend uses relative `/api`).
- Optional public URL only: `VITE_SITE_URL=https://matchwise-ai-latest.onrender.com`.
- On Render (Docker runtime): set `BACKEND_URL` on the **frontend** Nginx service to your backend Render URL (e.g. `https://<backend-service>.onrender.com`).

## 3. Admin Server (`admin/server/.env`)
- `PORT=4000`, `NODE_ENV=production`
- `MONGODB_URI` (pointing to the same `/genai` database)
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`
- `ADMIN_CLIENT_URL`: Origin of the admin frontend
- `ADMIN_REGISTER_SECRET`: Strong random secret (required to register new admins via API; otherwise use `node scripts/create-admin.js`).

## 4. Secret Rotation Instructions (Required Due to Git History)
Because `.env` files were committed in earlier git history, rotate the following credentials immediately:
1. **MongoDB Atlas**: Change the database user's password and update `MONGO_URI` in Render & local `.env`.
2. **JWT Secrets**: Generate new secrets (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`) for `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`.
3. **Google Gemini**: Revoke and regenerate `GOOGLE_GENAI_API_KEY` in Google AI Studio.
4. **RapidAPI**: Rotate `RAPID_API_KEY` in the RapidAPI dashboard.
5. **Gmail SMTP**: Revoke the existing Gmail App Password and generate a new one for `SMTP_PASS`.
