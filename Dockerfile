FROM oven/bun:1.3.3-alpine AS builder

WORKDIR /app

COPY package.json bunfig.toml bun.lock ./

RUN bun install --frozen-lockfile

COPY . .

RUN bun run build

FROM joseluisq/static-web-server:2.44.4-alpine AS runner

WORKDIR /home/sws

COPY --from=builder --chown=sws:sws /app/dist/parsun-portal-web/browser /home/sws/public

ENV SERVER_HOST=0.0.0.0 \
    SERVER_PORT=8080 \
    SERVER_ROOT=/home/sws/public \
    SERVER_FALLBACK_PAGE=/home/sws/public/index.html \
    SERVER_HEALTH=true \
    SERVER_COMPRESSION=true

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 CMD wget -q --spider http://127.0.0.1:${PORT:-${SERVER_PORT}}/health || exit 1

CMD ["sh", "-c", "export SERVER_PORT=\"${PORT:-${SERVER_PORT}}\"; exec static-web-server"]
