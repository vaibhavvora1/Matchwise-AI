# Stage 1: Build Admin frontend
FROM node:24-alpine AS builder
WORKDIR /app
RUN apk upgrade --no-cache
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: Serve using node runner with preview or static server
FROM node:24-alpine AS runner
WORKDIR /app
RUN apk upgrade --no-cache
COPY package*.json ./
RUN npm ci --only=production \
    && rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
COPY --from=builder --chown=node:node /app/dist ./dist
COPY --from=builder --chown=node:node /app/vite.preview.config.js ./vite.preview.config.js
RUN chown node:node /app

ENV PORT=3001
EXPOSE 3001
USER node
CMD ["node", "node_modules/vite/bin/vite.js", "preview", "--config", "./vite.preview.config.js", "--port", "3001", "--host"]
