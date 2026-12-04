# =============================================================================
# Frontend - Dockerfile
# Port: 3000
# Role: Next.js 16 frontend application
# =============================================================================

# Multi-stage build for Next.js frontend
# Use Node 22 LTS for latest features and long-term support
FROM node:22-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Copy package files only
COPY package*.json ./
# Install all dependencies for build time (PostCSS/autoprefixer)
RUN npm install --no-audit --no-fund --fetch-retries=5 --fetch-retry-maxtimeout=120000 --fetch-timeout=600000

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . ./

# Build-time public configuration. Values are supplied per environment via
# `podman build --build-arg` (never baked in — see .cline/rules/env-policy.md);
# Next.js inlines these into the client bundle at build.
ARG NEXT_PUBLIC_AUTH0_DOMAIN
ARG NEXT_PUBLIC_AUTH0_CLIENT_ID
ARG NEXT_PUBLIC_AUTH0_AUDIENCE
ARG NEXT_PUBLIC_AUTH_URL
ARG NEXT_PUBLIC_DOC_DATA_CON_URL
ARG NEXT_PUBLIC_REPO_DATA_CON_URL
ARG NEXT_PUBLIC_LOG_DATA_CON_URL
ARG NEXT_PUBLIC_LOG_UNI_PROC_URL
ARG NEXT_PUBLIC_CLIENT_CONNECTOR_URL
ARG NEXT_PUBLIC_FEATURE_TOGGLE_URL
ARG NEXT_PUBLIC_APP_URL
ARG NEXT_PUBLIC_AUTH0_LOGOUT_REDIRECT_URI
ARG NEXT_PUBLIC_API_TIMEOUT
ARG NEXT_PUBLIC_API_RETRIES
ARG NEXT_PUBLIC_API_RETRY_DELAY
ARG NEXT_PUBLIC_LOG_LEVEL

# Build the frontend
RUN npm run build

# Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production

RUN apk add --no-cache dumb-init curl
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy built application with strict ownership (regular Next.js server output)
COPY --chown=nextjs:nodejs --from=builder /app/.next ./.next
COPY --chown=nextjs:nodejs --from=builder /app/public ./public

# Copy all runtime dependencies from deps stage
COPY --chown=nextjs:nodejs --from=deps /app/node_modules ./node_modules

# Copy custom runtime scripts
COPY --chown=nextjs:nodejs start.js ./
COPY --chown=nextjs:nodejs preload-dns.js ./

# For local development/testing: copy .env.local as .map.env
# Production (AKS/Fargate) will mount .map.env and .secret.env via ConfigMap/Secret
# Per env-policy: env files are NOT baked into production images.
COPY --chown=nextjs:nodejs .env.local ./.map.env

USER nextjs

EXPOSE 3000

# PORT/HOSTNAME are supplied at runtime via .map.env / .secret.env
# (see .cline/rules/env-policy.md)

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD curl -f http://localhost:${PORT}/ || exit 1

# Use dumb-init as PID 1 for proper signal handling
ENTRYPOINT ["dumb-init", "--"]

CMD ["node", "start.js", "start"]
