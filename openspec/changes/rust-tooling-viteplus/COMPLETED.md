# rust-tooling-viteplus — Ready

Status: ready
Date: 2026-12-16

## What changed

- Production `Dockerfile` now builds with `oven/bun:1.3.3-alpine`, installs from `bun.lock` with `--frozen-lockfile`, and serves the SPA with `joseluisq/static-web-server:2.44.4-alpine` (Rust).
- `static-web-server` is configured with SPA fallback, compression, `/health`, and maps the platform `PORT` to `SERVER_PORT`.
- `Dockerfile.dev` and `Dockerfile.test` use the Bun image with `bun.lock` and `--frozen-lockfile`.
- Toolchain migrated to Vite+ 1.11.0 (Vite 8.4.4/Rolldown, Vitest 5.1.2, Oxlint 1.98.0, Oxfmt 0.83.0).
- Prettier was removed and replaced by Oxfmt; `.prettierrc.json` and `.prettierignore` were deleted.
- `vitest.config.mts` was merged into `vite.config.ts` and removed.
- Vitest was upgraded from 3.2.7 to 5.1.2; test imports now use `vite-plus/test`.
- `tsconfig.app.json` and `tsconfig.spec.json` were updated for TypeScript 6-compatible type checking, and spec types now use `vite-plus/test/globals`.
- Test fixtures were aligned with current domain interfaces, and strict type errors in specs were fixed.
- All 48 Oxlint and type-aware warnings were resolved: unused imports/variables, regex escapes, ternary expressions used as statements, redundant types, floating promises, and unbound method references.
- CI now sets up Node 22 and runs `bun run check` before tests and the Angular production build.
- `README.md` and `docs/RUST-TOOLING-VERIFICATION.md` were updated with the new toolchain and runtime.

## Files changed

### Infrastructure and tooling

- `Dockerfile`, `Dockerfile.dev`, `Dockerfile.test`
- `package.json`, `bun.lock`
- `vite.config.ts`, removed `vitest.config.mts`
- removed `.prettierrc.json`, `.prettierignore`
- `tsconfig.app.json`, `tsconfig.spec.json`
- `.gitignore`, `.github/workflows/ci.yml`
- `README.md`, `docs/RUST-TOOLING-VERIFICATION.md`
- `docs/MOBILE.md`, `docs/modules/README.md`, `docs/project/E2E_TEST_PROPOSAL.md`, `docs/project/README.md` (Oxfmt formatting)
- `openspec/changes/portal-payment-invoice-allocation/*.md` (Oxfmt formatting)
- `docker-compose.yml` (pre-existing `BACKEND_URL` change preserved; Oxfmt quote formatting)

### Source and tests

- 59 spec files: Vitest imports migrated to `vite-plus/test`
- `e2e/auth.spec.ts`, `e2e/modules.spec.ts`
- `src/app/core/pdf-viewer/services/pdf-viewer.service.spec.ts`
- `src/app/features/dashboard/pages/dashboard-page.component.spec.ts`
- `src/app/features/dashboard/services/application/dashboard.service.spec.ts`
- `src/app/features/invoices/components/invoice-payment-dialog/invoice-payment-dialog.component.spec.ts`
- `src/app/features/invoices/pages/invoices-page.component.spec.ts`
- `src/app/features/invoices/services/application/invoices.service.spec.ts`
- `src/app/features/orders/pages/orders-page.component.spec.ts`
- `src/app/features/products/pages/products-page.component.spec.ts`
- `src/environments/environment.mobile-local.spec.ts`, `src/environments/environment.prod.spec.ts`

## Verification

- Tests: 60 files, 319 tests passed (local and inside `parsun-portal-web:test` Docker image).
- Coverage: 73.82% lines, 71.45% statements, 50.19% branches, 59.85% functions. No new production code was introduced; changes are tooling, configuration, infrastructure, and test typing.
- Checks: `vp check` passed with **0 errors and 0 warnings**; formatting clean on 289 files.
- Angular production build: passed (`bun run build`, 1.11 MB initial bundle; pre-existing `@stomp/stompjs` CommonJS warning).
- Production Docker image: built successfully; runtime image 34.2 MB; `node` and `bun` absent from runtime; runs as `sws` user.
- Runtime checks: `/` 200, `/dashboard` SPA fallback 200, `/health` 200, `PORT=4000` override works, Docker health status reported `healthy`.
- Dev Docker image: built successfully.
- Security/Unix: `static-web-server` runtime is rootless (`uid=1000 sws`).

## How to verify

```bash
bun install --frozen-lockfile
bun run check
bun run test:run
bun run build
docker build -f Dockerfile -t parsun-portal-web:sws .
docker run --rm -e PORT=8080 -p 8080:8080 parsun-portal-web:sws
curl -i http://localhost:8080/health
```

Note: Angular CLI remains the build and dev server because Vite+ does not replace Angular's compiler. Angular 21 build output still uses Angular CLI's bundled Vite 7; Vite+ supplies Vite 8/Rolldown for tests and checks. Moving the Angular build itself to Vite 8 requires Angular 22 and TypeScript 6.
