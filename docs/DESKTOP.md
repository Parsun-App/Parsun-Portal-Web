# Desktop App (Tauri 2)

The portal can run as a native desktop app using Tauri 2, reusing the Angular web build. Desktop uses the regular web layout (header + sidebar), not the Ionic mobile shell.

## Prerequisites

- Rust toolchain (`cargo`, `rustc`)
- Tauri CLI installed as a dev dependency (`bun install`)
- Linux: `webkit2gtk-4.1`, `gtk3`, `librsvg`, `xdo`, `openssl`
- macOS: Xcode Command Line Tools
- Windows: WebView2 and MSVC Build Tools

## Commands

```bash
# Development window (Angular dev server on port 4300 + Tauri)
bun run desktop:dev

# Linux/Wayland fallback when WebKitGTK renders blank or glitched layers
bun run desktop:dev:linux

# Production build and installers
bun run desktop:build
```

## Configuration

- `src-tauri/tauri.conf.json`: `frontendDist` points to `../dist/parsun-portal-web/browser`, `devUrl` to `http://localhost:4300`, and the window is 1280x800 (minimum 1024x700).
- `src-tauri/Cargo.toml` and `src-tauri/src/lib.rs`: plugins `dialog`, `fs`, and `opener`.
- `src-tauri/capabilities/default.json`: desktop permissions.
- `proxy.conf.js`: uses `BACKEND_URL` when set (Docker dev), otherwise falls back to `http://localhost:8080` for host/Tauri development.

## Platform behavior

- `PlatformService.isTauri()` detects the desktop runtime.
- PDFs and downloads in Tauri use the native save dialog (`@tauri-apps/plugin-dialog`), write with `@tauri-apps/plugin-fs`, and open with `@tauri-apps/plugin-opener`.
- PDF preview uses the desktop document-ready view instead of an iframe because system WebViews do not consistently render embedded PDFs.
- Tokens use the WebView's `localStorage` on desktop.

## Production note

For now only the web application is packaged and deployed to production (Docker, CI and Railway run the Angular web build only). Native mobile and desktop apps are local/development targets and are excluded from the Docker build context. When desktop distribution is enabled later, a built Tauri app will load from a Tauri origin (`tauri://localhost` or `http://tauri.localhost`), so either those origins must be allowed in `parsun-api` CORS or API calls must go through Tauri's HTTP plugin/native commands.
