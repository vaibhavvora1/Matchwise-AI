FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV ADMIN_SERVER_PORT=4000

RUN apk upgrade --no-cache
COPY package*.json ./
RUN npm ci --only=production \
    && rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx

COPY . .

USER node
EXPOSE 4000
CMD ["node", "server.js"]
