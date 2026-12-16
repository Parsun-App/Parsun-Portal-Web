# Rust tooling verification

Verification of which structures in `Parsun-Portal-Web` can move to Rust-based tools or runtimes, based on the current lockfile, build configuration, native projects, and container setup.

## Current state

| Concern | Current setup |
| --- | --- |
| Framework | Angular 21.2.15, CLI and build 21.2.13 |
| Language | TypeScript 5.9 strict |
| Build | `@angular/build:application` with esbuild 0.27.3 and Vite 7.3.2 |
| Package manager | Bun 1.3.3 in `packageManager`, `angular.json`, CI, and Dockerfiles |
| Tests | Vitest 3.2.6 with `@analogjs/vite-plugin-angular` 2.5.3 |
| Styling | Tailwind CSS 4.3 through `@tailwindcss/postcss` |
| Formatting | Prettier 3.6.2; no ESLint |
| Desktop | Tauri 2 with Rust 1.92, plugins `log`, `dialog`, `fs`, and `opener` |
| Mobile | Capacitor 9 and Ionic 9 with Android and iOS projects |
| Deployment | Static SPA served from a Node 22 Alpine image using `serve` |

Bun is already adopted across the repository. Bun is implemented in Zig with JavaScriptCore, not Rust, so there is no further Rust gain from the package manager.

Rust components already present:

- Tauri 2 desktop shell in `src-tauri`.
- `@tailwindcss/oxide` 4.3.0 and `lightningcss` 1.32.0 power Tailwind CSS 4.
- `oxc-parser` is used by `@analogjs/vite-plugin-angular`.
- `rolldown` 1.0.0-rc.4 is a dependency of `@angular/build` 21.2.13 and is used by the default chunk optimizer.

## Opportunities

### 1. Production container with a Rust static server

Replace the runner stage that installs Node, Bun, and the JavaScript `serve` package with `static-web-server`, a Rust binary with SPA fallback support. Use `oven/bun:1.3.3-alpine` for the builder stage instead of `node:22-alpine` plus a Bun install script.

Also fix reproducibility: the current `Dockerfile` copies `package.json` and `bunfig.toml` but not `bun.lock`, and runs `bun install` without `--frozen-lockfile`. `Parsun-App` already does this correctly.

Files: `Dockerfile`, `Dockerfile.dev`.

Expected impact: smaller production image, lower memory use, no Node or JavaScript server in production, reproducible installs.

Risk: low.

### 2. Rolldown chunk optimization and Vite 8 readiness

Angular CLI 21.2 already depends on `rolldown` 1.0.0-rc.4 and uses it by default for chunk optimization. Confirm production builds use it.

The application bundler remains esbuild 0.27.3 and the dev server remains Vite 7.3.2, pinned by `@angular/build`. Vite 8 makes Rolldown the default bundler, but Angular CLI must adopt it first. Replacing Vite with `rolldown-vite` inside the Angular builder is not supported today.

Action: verify chunk optimization in production builds and track Angular CLI releases for Vite 8 and Rolldown adoption.

Risk: low.

### 3. Rust formatter and linter

Prettier can be replaced or complemented by Biome or Oxfmt for TypeScript, JSON, and CSS. Prettier currently has more mature formatting for Angular HTML templates, so a pilot with TypeScript-only coverage is safer than a full replacement. `oxlint` can be added as a fast TypeScript linter; the repository has no ESLint today, so this is additive.

Files: `package.json`, new formatter and linter configuration, CI workflow.

Note: CI runs tests and build but not `format:check`.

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

- Deploy workflow installs Node 20 and `@railway/cli` with npm; Bun or a direct binary install can replace it.
- Confirm no remaining Node-only script assumptions in root scripts.

Files: `.github/workflows/deploy.yml`.

Risk: low.

## Not recommended

| Tool | Reason |
| --- | --- |
| Angular CLI and compiler | No alternative runtime; Angular tooling is Node/TypeScript |
| TypeScript | No Rust replacement supported by Angular |
| Vitest | Runs on Vite and integrates with Angular through Analog; Bun test does not cover Angular testing needs |
| Playwright | No mature Rust replacement for end-to-end browser testing |

## Related cleanup findings

1. `@angular/ssr`, `@angular/platform-server`, `express`, `@types/express`, and `autoprefixer` are declared in `package.json`, but there is no `server.ts` and no `server` target in `angular.json`. Verify and remove unused dependencies.
2. `angular.json` defines the `test` target with `@angular/build:karma`, while scripts run Vitest. The Karma target is unused legacy configuration.
3. `Dockerfile` does not copy `bun.lock` and runs `bun install` without `--frozen-lockfile`.

## Recommended order

1. Replace the production runner with `static-web-server`, use `oven/bun:1.3.3-alpine`, and fix lockfile reproducibility.
2. Verify Rolldown chunk optimization in production builds and track Angular CLI support for Vite 8.
3. Pilot Biome or Oxfmt and `oxlint`, then add format and lint checks to CI.
4. Move native desktop behavior into custom Tauri commands.
5. Remove unused SSR and Express dependencies and the legacy Karma target.
6. Evaluate Tauri 2 mobile versus Capacitor as a separate decision.
