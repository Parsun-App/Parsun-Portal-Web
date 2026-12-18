# portal-mobile-ionic — Ready

Status: ready
Date: 2026-12-15

## What changed

- Added Ionic 9 + Capacitor 9 to the existing Angular 21 codebase, keeping the web build and desktop layout unchanged.
- Added Android and iOS native projects (`android/`, `ios/` with Swift Package Manager).
- Native mobile shell: Ionic header with notifications and avatar profile popover (profile, dark mode toggle, logout), content, footer with five bottom tabs; desktop web keeps header + sidebar.
- Platform abstraction (`PlatformService`) with a dev-only browser override (`localStorage['portal.mobileShell']`) to preview the mobile shell.
- Token storage adapter: localStorage on web, Capacitor Preferences with pre-bootstrap cache on native.
- Native-aware PDF/document download and sharing (Filesystem + Share) including dashboard catalog download.
- Absolute API file URLs for product images, WebSocket token read via AuthService, local PrimeIcons bundle, safe-area viewport.
- Extracted `ThemeService` and shared portal navigation items.
- Added mobile documentation and npm/bun scripts.

## Files changed

Modified: `.gitignore`, `.prettierignore`, `README.md`, `docs/README.md`, `package.json`, `bun.lock`, `src/index.html`, `src/styles.css`, `src/app/app.component.*`, `src/app/app.config.ts`, `src/app/core/layouts/**`, `src/app/core/notifications/services/websocket/notification-websocket.service.ts`, `src/app/core/pdf-viewer/**`, `src/app/features/auth/services/application/auth.service.ts`, `src/app/features/dashboard/pages/dashboard-page.component.ts`, `src/app/features/orders/components/order-form-dialog/order-form-dialog.component.ts`, `src/app/features/products/**`.

Created: `capacitor.config.ts`, `android/`, `ios/`, `docs/MOBILE.md`, `src/app/core/platform/**`, `src/app/core/storage/**`, `src/app/core/theme/theme.service*`, `src/app/core/layouts/mobile/**`, `src/app/core/layouts/portal-navigation.ts`, `src/app/core/layouts/portal-layout.component.css`, `src/app/shared/utils/api-file-url*`, `openspec/changes/portal-mobile-ionic/**`.

## Verification

- Tests: 274 passed (54 files), 20 new tests.
- Build: production build succeeded; initial bundle 1.14 MB (budget 1.5 MB warning / 2 MB error).
- Capacitor: `cap add android`, `cap add ios --packagemanager SPM`, and `cap sync` succeeded.
- Android SDK 37.0, build-tools 37.0.0, platform-tools 37.0.3, emulator 37.3.10 installed locally; `./gradlew assembleDebug` succeeded (APK 7.3 MB, `com.parsun.portal`, label `Parsun Portal`, compile/target SDK 37).
- Emulator `parsun-pixel` (Android 17, x86_64) created; APK installed and launched; login page renders correctly in WebView.
- Docker dev container rebuilt with renewed `node_modules` volume after adding dependencies; web login page and mobile shell preview both verified on `http://localhost:4000`. Login button keeps PrimeNG styles (6px radius/padding).
- Styling regression found and fixed during emulator verification: Ionic global CSS was overriding PrimeNG button styles because it was unlayered; Ionic CSS now imports into `layer(base)`, restoring PrimeNG styles and Tailwind utilities.
- Dark mode fixed for Ionic chrome: `ThemeService` toggles `ion-palette-dark` alongside `my-app-dark` (also pre-boot in `index.html`) and `@ionic/angular/css/palettes/dark.class.css` is imported; mobile menu, header, content, footer and bottom nav now switch correctly, and desktop toggle verified.
- Prettier: all changed/new files pass (repo-wide `format:check` still reports pre-existing unformatted files unrelated to this change).
- Browser smoke check (Playwright, 390x844 mobile viewport and 1280x800 desktop):
  - Web layout renders desktop sidebar and no mobile shell.
  - Dev override renders Ionic mobile shell with menu, header, content, footer, 5 tabs.
  - Menu opens and navigation from menu to `/products` works.
  - No console errors beyond expected API failures without a running backend.

## How to verify

```bash
bun install
bun run test:run
bun run build:mobile
bun run cap:sync
bun run android   # Android device/emulator
bun run ios       # macOS + Xcode
```

Browser preview of mobile shell:

```js
localStorage.setItem('portal.mobileShell', 'true');
location.reload();
```

## Follow-ups

- ~~`parsun-api` CORS must allow native origins (`capacitor://localhost`, `http://localhost`, `https://localhost`).~~ Verified 2026-12-15: preflight OPTIONS returns 200 with `Access-Control-Allow-Origin` for `capacitor://localhost`, `http://localhost`, `https://localhost`, and `http://localhost:4200`, plus `Access-Control-Allow-Credentials: true` and methods GET, POST, PUT, DELETE, OPTIONS, PATCH.
- Manual verification on physical Android device and iOS simulator/device (iOS requires macOS).
- Production API CORS: login request from emulator (`Origin: https://localhost`) to `https://parsun-api-production-2c6f0b6b.up.railway.app` is currently blocked (`No 'Access-Control-Allow-Origin' header`); the backend CORS configuration verified on localhost:8080 must be deployed to Railway as well.
- Mobile UI polish: logo moved to header start with left offset; notification and profile popovers centered on small screens; dashboard recent activity has a mobile card layout showing reference/number; products page catalog download button removed; product list/detail stock labels aligned (`Stock disponible` / singular-plural units); detail dialog headers hardened to wrap long names; detail line tables scroll horizontally on narrow screens.
- Local Android testing workflow added: `mobile-local` Angular configuration (`http://localhost:8080/api`) + `CAPACITOR_LOCAL_DEV=true` Capacitor mode (`androidScheme: http`, cleartext enabled) + `adb reverse tcp:8080 tcp:8080`. Verified in emulator: login request reaches local `parsun-api` and returns 401 `Invalid credentials` displayed in the app. Note: on Android 17 emulator the WebView could not reach `10.0.2.2` (request hung); `adb reverse` + `localhost` works and is portable across emulator and USB devices.
- Consider encrypted Keychain/Keystore storage instead of Capacitor Preferences for long-lived tokens.
- Camera/gallery upload integration for payment receipts.
- App icons/splash assets, signing, store pipelines, and push notifications.
