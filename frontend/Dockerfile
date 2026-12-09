FROM node:24.11.1-alpine3.22 AS builder

ARG VITE_API_URL=https://matchwise-ai-1-3bpz.onrender.com/api

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginxinc/nginx-unprivileged:stable-alpine AS runtime

ENV NGINX_ENVSUBST_FILTER=^(BACKEND_URL|PORT)$
ENV PORT=8080

COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 8080

# Explicitly run the production container as non-root.
USER 101