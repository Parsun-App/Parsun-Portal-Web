# Design: Rust tooling and Vite+ adoption

## Production container

- Builder: `oven/bun:1.3.3-alpine`.
- Dependency install: copy `package.json`, `bunfig.toml`, `bun.lock` and run `bun install --frozen-lockfile`.
- Artifact: `dist/parsun-portal-web/browser`.
- Runtime: `joseluisq/static-web-server:2.44.4-alpine`.
- Static root: `/home/sws/public`.
- SPA fallback: `/home/sws/public/index.html`.
- Health endpoint: `/health` enabled through `SERVER_HEALTH=true`.
- Port compatibility: the command maps the platform-provided `PORT` variable to `SERVER_PORT`, defaulting to `8080`.

## Vite+ toolchain

- Vite+ requires Vitest 4+ before migration; Vitest is upgraded to 4.1.12 first and the suite is validated.
- `vite-plus` replaces the standalone Vite/Vitest dependencies.
- A single `vite.config.ts` holds the Angular Vitest plugin, test settings, aliases, lint, format, and run configuration.
- `ng build` and `ng serve` remain the Angular build and development commands because Angular CLI owns the Angular compiler.
- Prettier is replaced only if Oxfmt migration produces a clean, reviewable result; otherwise formatting stays on Prettier and the limitation is documented.

## Verification

- `vp check`
- `vp test run`
- `vp test --coverage`
- `ng build --configuration production`
- Docker production image build, `/` response, SPA fallback, `/health`, PORT mapping, and absence of Node in the runtime stage.
- Docker test profile run.
