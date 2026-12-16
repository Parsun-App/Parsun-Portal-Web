# Rust tooling verification

Verification of which structures in `Parsun-Portal-Web` can move to Rust-based tools or runtimes, based on the current lockfile, build configuration, native projects, and container setup.

## Current state

| Concern         | Current setup                                                                                  |
| --------------- | ---------------------------------------------------------------------------------------------- |
| Framework       | Angular 21.2.19, CLI and build 21.2.19                                                         |
| Language        | TypeScript 5.9 strict                                                                          |
| Build           | `@angular/build:application` with esbuild 0.27.3 and Vite 7.3.6                                |
| Package manager | Bun 1.3.3 in `packageManager`, `angular.json`, CI, and Dockerfiles                             |
| Toolchain       | Vite+ 1.11.0: Vite 8.4.4 core/Rolldown, Vitest 5.1.2, Oxlint 1.98.0, Oxfmt 0.83.0              |
| Tests           | Vite+ test runner (Vitest 5.1.2) with `@analogjs/vite-plugin-angular`                          |
| Styling         | Tailwind CSS 4.3 through `@tailwindcss/postcss`                                                |
| Formatting      | Oxfmt; Oxlint enabled through `vp check`                                                       |
| Desktop         | Tauri 2 with Rust 1.92, plugins `log`, `dialog`, `fs`, and `opener`                            |
| Mobile          | Capacitor 9 and Ionic 9 with Android and iOS projects                                          |
| Deployment      | Static SPA served by `static-web-server` 2.44.4 (Rust) from an `oven/bun:1.3.3-alpine` builder |

Bun is already adopted across the repository. Bun is implemented in Zig with JavaScriptCore, not Rust, so there is no further Rust gain from the package manager.

Rust components already present:

- Tauri 2 desktop shell in `src-tauri`.
- `@tailwindcss/oxide` 4.3.0 and `lightningcss` 1.32.0 power Tailwind CSS 4.
- `oxc-parser` is used by `@analogjs/vite-plugin-angular`.
- `rolldown` is used by Vite+ and by Angular CLI chunk optimization.
- `static-web-server` serves the production SPA.
- Oxlint and Oxfmt run through Vite+.

## Opportunities

### 1. Production container with a Rust static server

Status: applied.

The production `Dockerfile` builds with `oven/bun:1.3.3-alpine`, installs `bun.lock` with `--frozen-lockfile`, and serves the Angular browser bundle with `joseluisq/static-web-server:2.44.4-alpine`. The runtime maps the platform `PORT` variable to `SERVER_PORT`, enables SPA fallback, compression, and the `/health` endpoint. `Dockerfile.dev` and `Dockerfile.test` also use the Bun image and frozen lockfile.

Expected impact: smaller production image, lower memory use, no Node or JavaScript server in production, reproducible installs.

Risk: low.

### 2. Rolldown chunk optimization and Vite 8 readiness

Status: partially verified.

Vite+ uses Vite 8.4.4 and Rolldown for tests and checks. Angular CLI 21.2.19 still pins its own Vite 7.3.6 and esbuild for `ng build`, with Rolldown used for chunk optimization. Production builds were verified. Moving the Angular build itself to Vite 8 requires Angular 22 and TypeScript 6.

Replacing Vite with `rolldown-vite` inside the Angular builder is not supported today.

Risk: low.

### 3. Rust formatter and linter

Status: applied.

Prettier was replaced by Oxfmt, and Oxlint was added through Vite+ `vp check`. The migration rewrote Vitest imports to `vite-plus/test`. All Oxlint and TypeScript warnings were resolved, and CI now runs `bun run check` in addition to tests and the Angular build.

Risk: medium for template formatting, low for TypeScript files.

### 4. Extend the Tauri Rust shell

The desktop app already uses Rust. Native behavior can move from JavaScript plugins into custom Tauri commands in `src-tauri/src`:

- Native file download and PDF handling instead of plugin calls from `src/app/core/platform`.
- Native HTTP client for API requests to avoid CORS and origin handling once desktop distribution is enabled.
- Native secure token storage if desktop distribution requires it.

Files: `src-tauri/src/lib.rs`, `src-tauri/capabilities/default.json`, `src-tauri/Cargo.toml`, `src/app/core/platform/*`.

Risk: medium.

### 5. Consolidate mobile on Tauri 2 mobile

The portal currently ships two native runtimes: Tauri 2 for desktop and Capacitor 9 for Android and iOS. Tauri 2 supports mobile targets, which would unify both around one Rust core and remove `@capacitor/*` dependencies (`core`, `android`, `ios`, `filesystem`, `preferences`, `share`).

Required replacements: Preferences token storage, filesystem access, and sharing must map to Tauri equivalents or custom Rust commands.

Risk: high. Tauri mobile has a smaller plugin ecosystem than Capacitor and requires validation of Android and iOS build toolchains and native behavior. Evaluate only after the desktop distribution is enabled.

### 6. Scripts and CI that assume Node

- Deploy workflow still installs Node 20 and `@railway/cli` with npm.
- CI now sets up Node 22 for Vite+ and keeps Bun for installs.
- Confirm no remaining Node-only script assumptions in root scripts.

Files: `.github/workflows/deploy.yml`.

Risk: low.

## Not recommended

| Tool                     | Reason                                                                       |
| ------------------------ | ---------------------------------------------------------------------------- |
| Angular CLI and compiler | No alternative runtime; Angular tooling is Node/TypeScript                   |
| TypeScript               | No Rust replacement supported by Angular                                     |
| Vitest                   | Replaced by Vite+ test runner; Bun test does not cover Angular testing needs |
| Playwright               | No mature Rust replacement for end-to-end browser testing                    |

## Related cleanup findings

1. `@angular/ssr`, `@angular/platform-server`, `express`, `@types/express`, and `autoprefixer` are declared in `package.json`, but there is no `server.ts` and no `server` target in `angular.json`. Verify and remove unused dependencies.
2. `angular.json` defines the `test` target with `@angular/build:karma`, while tests run through Vite+. The Karma target is unused legacy configuration.
3. `Dockerfile` now copies `bun.lock` and runs `bun install --frozen-lockfile`. Resolved.

## Recommended order

1. Replace the production runner with `static-web-server`, use `oven/bun:1.3.3-alpine`, and fix lockfile reproducibility. Done.
2. Verify Rolldown chunk optimization in production builds and track Angular CLI support for Vite 8. Production build verified; Angular 22 pending.
3. Adopt Biome or Oxfmt and `oxlint`, then add format and lint checks to CI. Done with Oxfmt and Oxlint.
4. Move native desktop behavior into custom Tauri commands.
5. Remove unused SSR and Express dependencies and the legacy Karma target.
6. Evaluate Tauri 2 mobile versus Capacitor as a separate decision.
