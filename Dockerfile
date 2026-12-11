# ─── Vriddhanand Ashram — Multi-Stage Production Dockerfile ────────────────────
# Cross-platform compatible (Linux, macOS, Windows via Docker Desktop / Podman)

# Stage 1: Build the React frontend SPA
FROM node:22-slim AS build

WORKDIR /app

# Copy package manifests first for optimal layer caching
COPY package*.json ./

# Install dependencies required for Vite build (skips native C++ compile scripts)
RUN npm ci --ignore-scripts

# Copy full repository and build production bundle into /app/dist
COPY . .
RUN npm run build

# ─── Stage 2: Production Runtime ───────────────────────────────────────────────
FROM node:22-slim AS runner

WORKDIR /app

# Runtime environment defaults
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=4000 \
    DB_PATH=/app/data/db.sqlite \
    UPLOADS_DIR=/app/data/uploads \
    STORAGE_PROVIDER=local

# ── System dependencies ─────────────────────────────────────────────────────
# dumb-init: signal forwarding (SIGTERM / SIGINT) for graceful shutdown
# ffmpeg: HLS video transcoding
# curl: healthcheck endpoint polling
RUN apt-get update && apt-get install -y --no-install-recommends \
    dumb-init \
    ffmpeg \
    curl \
    && rm -rf /var/lib/apt/lists/*

# ── Build tools for better-sqlite3 native addon ─────────────────────────────
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    make \
    g++ \
    && rm -rf /var/lib/apt/lists/*

# ── Persistent data directory (SQLite DB + uploaded files) ──────────────────
RUN mkdir -p /app/data /app/data/uploads && chmod -R 777 /app/data

# ── Install production Node dependencies & clean build tools ───────────────
COPY package*.json ./
RUN npm ci --omit=dev && apt-get purge -y --auto-remove make g++

# ── Copy built frontend artifacts and backend server code ───────────────────
COPY --from=build /app/dist ./dist
COPY server ./server
COPY public ./public

EXPOSE 4000

# Docker healthcheck
HEALTHCHECK --interval=20s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:4000/api/health || exit 1

# dumb-init handles PID 1 signals
ENTRYPOINT ["/usr/bin/dumb-init", "--"]
CMD ["node", "server/cluster.js"]
