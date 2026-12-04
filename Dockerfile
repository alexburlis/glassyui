# The distro trust store removes the compromised eMudhra certificate paths.
FROM node:24.22.1-alpine3.24@sha256:06d7adf3e0ef61a13f1d28682726366f97a15aa1888c934d3ecec86c33918b53 AS trusted-base
RUN apk add --no-cache --upgrade ca-certificates ca-certificates-bundle 'libssl3>=3.5.9-r0' 'libcrypto3>=3.5.9-r0' 'zlib>=1.3.2-r1' \
    && update-ca-certificates

# ── Stage 1: Build ──────────────────────────────────────────────
FROM trusted-base AS builder
ARG SOURCE_COMMIT
ARG NEXT_PUBLIC_SENTRY_DSN
WORKDIR /app
RUN corepack enable

# 1. Package manifests and dependency patches (cached until either changes)
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY patches ./patches
COPY vendor ./vendor
RUN --mount=type=cache,target=/root/.local/share/pnpm/store \
    NODE_OPTIONS="${NODE_OPTIONS:+$NODE_OPTIONS }--use-openssl-ca" pnpm install --frozen-lockfile

# 2. Source (filtered by .dockerignore), then the static build
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN --mount=type=secret,id=SENTRY_AUTH_TOKEN,env=SENTRY_AUTH_TOKEN \
    --mount=type=secret,id=SOURCE_COMMIT,env=BUILD_SOURCE_COMMIT \
    --mount=type=secret,id=NEXT_PUBLIC_SENTRY_DSN,env=BUILD_SENTRY_DSN \
    SOURCE_COMMIT="${BUILD_SOURCE_COMMIT:-$SOURCE_COMMIT}" \
    NEXT_PUBLIC_SENTRY_DSN="${BUILD_SENTRY_DSN:-$NEXT_PUBLIC_SENTRY_DSN}" \
    NODE_OPTIONS="${NODE_OPTIONS:+$NODE_OPTIONS }--use-openssl-ca" pnpm build

# ── Stage 2: Runtime ────────────────────────────────────────────
FROM trusted-base AS runner
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 NEXT_TELEMETRY_DISABLED=1

# Standalone output carries only the traced dependencies.
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public

USER node
EXPOSE 3000
CMD ["node", "--use-openssl-ca", "server.js"]
