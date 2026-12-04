FROM oven/bun:1-slim AS bun-bin

FROM node:22-slim

WORKDIR /app

# Copy Bun binary so container build installs strictly from bun.lock without npm ERESOLVE peer conflicts
COPY --from=bun-bin /usr/local/bin/bun /usr/local/bin/bun

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY . .

# Build frontend React/Vite bundle inside the container (web/PWA uses same-origin /api/*)
RUN npm run build

ENV NODE_ENV=production
ENV PORT=8080

EXPOSE 8080

CMD ["npm", "start"]
