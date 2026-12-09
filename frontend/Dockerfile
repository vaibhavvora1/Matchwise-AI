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

# Apply the latest Alpine security patches (fixes zlib 1.3.2-r0 -> 1.3.2-r1).
# The base image runs as non-root, so switch to root for the upgrade only.
USER root
RUN apk upgrade --no-cache
USER 101

COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 8080