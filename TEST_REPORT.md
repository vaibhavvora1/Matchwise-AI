# MatchWise AI — Test & Validation Report

## 1. Automated Checks Executed

| Check | Command | Result | Details |
| --- | --- | --- | --- |
| Backend Syntax / Build | `cd backend && npm run build` | **PASS** | `node --check server.js && node --check src/app.js` exited 0 |
| Backend Unit & Security Tests | `cd backend && npm test` | **PASS** | `10 passed, 0 failed` (`tests/welcomeEmail.test.js`, `tests/securityAndRoutes.test.js`) |
| Frontend ESLint | `cd frontend && npm run lint` | **PASS** | `0 errors, 1 warning` (React Compiler `watch()` advisory in `Register.jsx`) |
| Frontend Production Build | `cd frontend && npm run build` | **PASS** | `vite build` + `generate-sitemap.js` succeeded in `3.46s` |
| Frontend Bundle Secret Scan | `cd frontend && npm run check:dist-secrets` | **PASS** | No secret patterns detected in `frontend/dist` |
| Admin Server Syntax Check | `node --check admin/server/...` | **PASS** | `server.js`, `app.js`, `auth.controller.js`, `auth.routes.js` exited 0 |

## 2. Checks Blocked by Environment Limitations

| Check | Reason |
| --- | --- |
| `npm audit` | Blocked in offline sandbox (`ENOTFOUND registry.npmjs.org`); runs in GitHub Actions `ci.yml`. |
| `docker build` / `docker compose` | Docker Desktop daemon not running in Windows environment (`//./pipe/docker_engine` unavailable). |
| Live MongoDB / SMTP / Render E2E | No live database or network access in sandbox; unit/integration tests mock Mongoose models and Nodemailer transporter. |
| `admin/client` ESLint | `eslint` is not listed in `admin/client/package.json` `devDependencies` (Vite build check running separately). |
