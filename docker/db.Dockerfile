# ========================================
# Database Migration Dockerfile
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

# Copy necessary migration files
COPY apps/sim/drizzle.config.ts ./
COPY apps/sim/db ./db
COPY apps/sim/lib/env.ts ./lib/env.ts

# Command for migration
CMD ["bun", "run", "db:migrate"]