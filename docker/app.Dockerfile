# ========================================
# Development-Optimized Dockerfile  
# ========================================
FROM node:20-alpine AS base

# Install system dependencies and Bun for package management
RUN apk add --no-cache libc6-compat curl unzip bash && \
    curl -fsSL https://bun.sh/install | bash && \
    ln -s /root/.bun/bin/bun /usr/local/bin/bun

# Set working directory
WORKDIR /app

# Install dependencies first (for better caching)
COPY package.json bun.lock* ./
COPY apps/sim/package.json ./apps/sim/

# Install all dependencies with Bun
RUN bun install

# Copy all source files needed for build
COPY apps/ ./apps/
COPY packages/ ./packages/

# Install app-specific dependencies
WORKDIR /app/apps/sim  
RUN bun install

# Build the application (pre-compiled) with increased memory
RUN NODE_OPTIONS="--max-old-space-size=4096" bun run build

# Back to root for runtime
WORKDIR /app

# Production environment (but with volume mount for hot reload)
ENV NODE_ENV=production

# Expose port
EXPOSE 3000

# Start with production mode (pre-compiled, fast startup)
# Force production start even if volume mounted
CMD ["sh", "-c", "cd apps/sim && NODE_ENV=production npm run start"]
