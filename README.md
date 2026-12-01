# MatchWise AI

MatchWise AI is a React/Vite application with an Express API and MongoDB. The
frontend and backend are built and deployed as separate Docker images; the
frontend's Nginx server proxies `/api/` requests to the backend.

## Local development

Copy `backend/.env.example` to `backend/.env` and set MongoDB, JWT, Gemini, and
RapidAPI values. Do not place API credentials in any frontend environment
file. Start the API and frontend in separate terminals:

```powershell
cd backend
npm ci
npm run dev
```

```powershell
cd frontend
npm ci
npm run dev
```

Vite proxies `/api/` to `http://localhost:3000` by default. To use a different
local API host, set `API_PROXY_TARGET` in the shell that starts Vite.

To run the complete container stack, including a local MongoDB:

```powershell
Copy-Item backend/.env.example backend/.env
# Set valid local JWT secrets and API keys in backend/.env.
docker compose up --build
```

Open <http://localhost:8080>. Compose keeps the API at port 3000 and the
frontend at port 8080. The backend image serves only API routes; Nginx serves
the SPA and proxies `/api/` to the backend.

## Build images

```powershell
docker build -t vaibhavvora11/matchwise-ai-backend:local ./backend
docker build -t vaibhavvora11/matchwise-ai-frontend:local ./frontend
```

The frontend image requires the runtime environment variable `BACKEND_URL`,
which must be the backend origin without a trailing slash (for example,
`https://<backend-service>.onrender.com`). It is substituted into Nginx at
container startup and is never compiled into the JavaScript bundle.

## Render deployment

Create two Render **Web Services** using the Docker runtime:

1. **Backend service** — use the `vaibhavvora11/matchwise-ai-backend` image.
   Set `NODE_ENV=production`, `COOKIE_SECURE=true`, `MONGO_URI`,
   `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `GOOGLE_GENAI_API_KEY`,
   `RAPID_API_KEY`, and `CLIENT_URL` to the public frontend service URL. Let
   Render provide `PORT`; the image defaults to port 3000 locally.
   Configure health checks to use `/api/health`.
2. **Frontend service** — use the `vaibhavvora11/matchwise-ai-frontend` image.
   Set `BACKEND_URL` to the backend service's public origin, without a trailing
   slash. Nginx listens on Render's `PORT` (8080 by default locally); expose
   the service through Render's HTTPS endpoint.

The frontend makes same-origin requests. Nginx forwards those requests to the
backend, including the browser's frontend `Origin`; therefore `CLIENT_URL`
must exactly match the frontend's public origin. Refresh and CSRF cookies are
host-only cookies for the frontend hostname, remain `HttpOnly`/`Secure` as
configured by the API, and are forwarded transparently by Nginx. Do not set a
cookie `Domain` attribute.

## CI/CD setup

GitHub Actions runs backend/frontend checks, secret scanning, filesystem
scanning, and Dockerfile linting. To enable publishing and deployment, add
these repository secrets:

- `DOCKERHUB_USERNAME` — Docker Hub username
- `DOCKERHUB_TOKEN` — Docker Hub access token (not the account password)
- `RENDER_BACKEND_DEPLOY_HOOK` — backend Render deploy hook
- `RENDER_FRONTEND_DEPLOY_HOOK` — frontend Render deploy hook

The CD workflow publishes both images with the commit SHA and `latest` tags,
scans them before publishing, then deploys the backend before the frontend.
The workflow uses the GitHub `production` environment for deployment approval.

## Environment files

`backend/.env.example` contains placeholders for local API configuration.
`frontend/.env.example` only documents the public site URL used for SEO. Never
put API keys, JWT secrets, MongoDB credentials, or deploy credentials in
`VITE_*` variables: Vite embeds those values in public browser assets.
