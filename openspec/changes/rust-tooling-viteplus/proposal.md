# Proposal: Rust tooling and Vite+ adoption

## Intent

Move the production runtime to `static-web-server` (Rust) and consolidate the frontend toolchain on Vite+ 1.11 (Vite 8/Rolldown, Vitest 5, Oxlint, Oxfmt) while keeping Angular CLI as the Angular build and dev server.

## Scope

- Production `Dockerfile` uses `oven/bun:1.3.3-alpine` for the build stage and `joseluisq/static-web-server:2.44.4-alpine` for the runtime stage.
- All Dockerfiles install from `bun.lock` with `--frozen-lockfile`.
- Package manager, test runner, linter, and formatter migrate to Vite+.
- Angular application build and dev server remain `ng build` and `ng serve`.
- CI uses Vite+ for checks and tests; Angular build stays unchanged.

## Out of scope

- Angular 21 to 22 upgrade.
- Tauri custom native commands.
- Mobile runtime consolidation.
- Removal of unused SSR/Express dependencies and the legacy Karma target.
