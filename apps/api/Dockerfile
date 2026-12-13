FROM node:22-bookworm-slim AS base
WORKDIR /app
RUN corepack enable

FROM base AS deps
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
RUN pnpm install --frozen-lockfile=false

FROM deps AS build
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN pnpm --filter @virallens/shared build && pnpm --filter @virallens/api build \
  && test -f apps/api/dist/db/migrations/001_init.sql

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV STORAGE_BACKEND=supabase
COPY --from=build /app/package.json /app/pnpm-workspace.yaml ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/packages/shared ./packages/shared
COPY --from=build /app/apps/api ./apps/api
WORKDIR /app/apps/api
EXPOSE 4000
# Migrate then serve (idempotent schema_migrations table)
CMD ["sh", "-c", "node dist/db/migrate.js && node dist/server.js"]
