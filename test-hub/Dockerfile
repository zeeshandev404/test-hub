# Test Hub — one Dockerfile, two runtime targets (api / web).
# Used by docker-compose.yml on a VPS (e.g. Hostinger VPS). See docs/DEPLOYMENT.md.
#
#   docker build --target api -t test-hub-api .
#   docker build --target web -t test-hub-web \
#     --build-arg NEXT_PUBLIC_API_URL=https://api.yourdomain.pk \
#     --build-arg NEXT_PUBLIC_SITE_URL=https://yourdomain.pk .
#
# NOTE: NEXT_PUBLIC_* values are baked into the web bundle at BUILD time.
# Changing them later requires rebuilding the web image, not just a restart.

# ---------- install workspace dependencies (cached unless manifests change) ----------
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/shared/package.json packages/shared/package.json
RUN npm ci

# ---------- build shared + api + web ----------
FROM deps AS build
WORKDIR /app
COPY . .
# Public web config, baked in at build time (safe to expose; never put secrets here).
ARG NEXT_PUBLIC_API_URL=http://localhost:4000
ARG NEXT_PUBLIC_SITE_URL=http://localhost:3000
ARG NEXT_PUBLIC_GA_ID=
ARG NEXT_PUBLIC_ADSENSE_CLIENT_ID=
ARG NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_GA_ID=$NEXT_PUBLIC_GA_ID \
    NEXT_PUBLIC_ADSENSE_CLIENT_ID=$NEXT_PUBLIC_ADSENSE_CLIENT_ID \
    NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=$NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION \
    NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# ---------- API runtime ----------
FROM node:20-alpine AS api
ENV NODE_ENV=production PORT=4000
WORKDIR /app
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/package.json ./package.json
COPY --from=build --chown=node:node /app/packages/shared/package.json packages/shared/package.json
COPY --from=build --chown=node:node /app/packages/shared/dist packages/shared/dist
COPY --from=build --chown=node:node /app/apps/api/package.json apps/api/package.json
COPY --from=build --chown=node:node /app/apps/api/dist apps/api/dist
# Uploads live in <cwd>/uploads; compose mounts a named volume here.
RUN mkdir -p apps/api/uploads && chown node:node apps/api/uploads
USER node
WORKDIR /app/apps/api
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -q -O /dev/null "http://127.0.0.1:${PORT}/health" || exit 1
CMD ["node", "dist/index.js"]

# ---------- Web runtime ----------
FROM node:20-alpine AS web
ENV NODE_ENV=production PORT=3000 NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/package.json ./package.json
COPY --from=build --chown=node:node /app/packages/shared/package.json packages/shared/package.json
COPY --from=build --chown=node:node /app/packages/shared/dist packages/shared/dist
COPY --from=build --chown=node:node /app/apps/web/package.json apps/web/package.json
COPY --from=build --chown=node:node /app/apps/web/next.config.mjs apps/web/next.config.mjs
COPY --from=build --chown=node:node /app/apps/web/.next apps/web/.next
USER node
WORKDIR /app/apps/web
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -q -O /dev/null "http://127.0.0.1:${PORT}/" || exit 1
# package.json's start script hardcodes -p 3000; run next directly so $PORT wins.
CMD ["sh", "-c", "exec /app/node_modules/.bin/next start -p ${PORT:-3000} -H 0.0.0.0"]
