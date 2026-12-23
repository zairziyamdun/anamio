# Собирается из корня репозитория: docker compose -f deploy/compose.yml build
FROM node:22-slim AS app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/* && corepack enable
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
WORKDIR /app
# Зависимости скачиваются заново, только когда меняется lock-файл
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm fetch
COPY . .
RUN pnpm install --offline --frozen-lockfile && pnpm build
ENV NODE_ENV=production
WORKDIR /app/backend
USER node
CMD ["node", "dist/main.js"]

FROM caddy:2-alpine AS web
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY --from=app /app/frontend/dist /srv
