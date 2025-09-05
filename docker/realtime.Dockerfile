# ========================================
# Realtime Server Development Dockerfile
# ========================================
FROM oven/bun:alpine AS base

# Install system dependencies
RUN apk add --no-cache libc6-compat

# Set working directory
WORKDIR /app

# Install dependencies first (for better caching)
COPY package.json bun.lock* ./
COPY apps/sim/package.json ./apps/sim/

# Install all dependencies
RUN bun install

# Install app-specific dependencies
WORKDIR /app/apps/sim
RUN bun install

# Back to root for runtime
WORKDIR /app

# Development environment
ENV NODE_ENV=development

# Expose socket port
EXPOSE 3002
ENV PORT=3002 \
    SOCKET_PORT=3002

# Command for realtime server
CMD ["sh", "-c", "cd apps/sim && bun run dev:sockets"]