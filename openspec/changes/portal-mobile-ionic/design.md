# Design: Portal Mobile Ionic + Capacitor

## Strategy

Single Angular 21 codebase, two targets:

- Web: current `ng build` production output served by Docker/Railway.
- Native: same production browser output wrapped by Capacitor (`android/`, `ios/`).

Ionic UI shell is active only on native platforms; the desktop web layout is untouched. A dev-only localStorage flag (`portal.mobileShell`) allows previewing the mobile shell in a browser.

## Dependencies

Runtime:

- `@ionic/angular` 9.x
- `@capacitor/core`, `@capacitor/android`, `@capacitor/ios`
- `@capacitor/preferences`, `@capacitor/filesystem`, `@capacitor/share`

Dev:

- `@capacitor/cli`

## Architecture

### Platform abstraction

`core/platform/platform.service.ts`:

- Wraps `Capacitor.isNativePlatform()` and `Capacitor.getPlatform()`.
- Exposes `isNativePlatform()`, `isAndroid()`, `isIos()`, `useMobileShell()`.
- `useMobileShell()` returns true on native, or in non-production when `localStorage['portal.mobileShell'] === 'true'`.

### Token storage

`core/storage/token-storage.service.ts`:

- Root injectable with synchronous `getItem`/`setItem`/`removeItem` API.
- Web path: `localStorage` with null-safe guard.
- Native path: in-memory `Map` cache hydrated from `@capacitor/preferences` in `initialize()`; writes update cache and persist asynchronously.
- Registered with `provideAppInitializer(() => inject(TokenStorageService).initialize())` so synchronous reads in `AuthService` are ready before bootstrap.
- `AuthService`, websocket token read, and dark mode remain compatible; auth keys exported as shared constants.

### Ionic integration

`app.config.ts`:

- `provideIonicAngular()` and `{ provide: RouteReuseStrategy, useClass: IonicRouteStrategy }`.
  `app.component.ts`:
- On native, wraps `<router-outlet />` in `<ion-app>`; on web renders the router outlet directly.
  `PortalLayoutComponent`:
- Keeps existing desktop markup in the non-native branch.
- Native branch renders `MobilePortalLayoutComponent`.

`core/layouts/mobile/portal-mobile-layout.component`:

- `ion-header`/`ion-toolbar` with title, notification bell, and an avatar button opening a PrimeNG popover with profile, dark mode toggle, and logout.
- `ion-content` hosting the feature `<router-outlet />`.
- `ion-footer` with a compact bottom navigation bar (Dashboard, Productos, Pedidos, Facturas, Pagos), using PrimeIcons.
- Navigation items shared via `core/layouts/portal-navigation.ts`.

`core/theme/theme.service.ts`:

- Extracts dark mode persistence from `HeaderComponent` so both desktop header and mobile menu use one implementation.

### Documents and downloads

`core/platform/native-document.service.ts`:

- Converts a `Blob` to base64, writes it to Capacitor Filesystem `Directory.Cache`, and opens Capacitor Share with `files`.
  `core/platform/file-download.service.ts`:
- Web: blob URL + anchor click.
- Native: delegates to `NativeDocumentService`.

Consumers:

- `PdfViewerService` stores the last `Blob`; `download()` uses `FileDownloadService`, `openInBrowser()` uses native share on native and `window.open` on web.
- `PdfViewerDialogComponent` forces the mobile-friendly view on native (no iframe).
- `DashboardPageComponent.downloadCatalog()` uses `FileDownloadService`.

### Assets and WebSocket

- `shared/utils/api-file-url.ts` builds `${environment.apiUrl}/files/{photo}`; used by products page, product detail dialog, order form dialog.
- Websocket broker URL remains derived from `environment.apiUrl` origin; token now read via `AuthService.getAccessToken()`.
- PrimeIcons imported from `primeicons/primeicons.css` in global styles; CDN link removed from `index.html`.
- `index.html` viewport includes `viewport-fit=cover`; safe-area utilities applied in mobile shell.

### Capacitor configuration

`capacitor.config.ts`:

- `appId: 'com.parsun.portal'`, `appName: 'Parsun Portal'`, `webDir: 'dist/parsun-portal-web/browser'`, `server.androidScheme: 'https'`.
  Scripts: `build:mobile`, `cap:sync`, `android`, `ios`, `cap:open:android`, `cap:open:ios`.

## Backend companion requirement

`parsun-api` must allow native origins in CORS (`capacitor://localhost` for iOS, `http://localhost` / `https://localhost` for Android) in addition to the web origin. Not changed in this repository.

## Alternatives considered

- Separate mobile repository sharing a library: cleaner long-term but much larger effort; rejected for first delivery.
- Ionic shell for all viewports including desktop web: rejected to avoid visual regression on the existing web portal.
- Async AuthService initialization: rejected to keep synchronous guards/interceptors; solved with pre-bootstrap initializer and in-memory cache.

## Testing

- Unit tests for `PlatformService`, `TokenStorageService` (web and native mocked Preferences), `api-file-url`, `FileDownloadService`/`NativeDocumentService` branching, `ThemeService`, and mobile shell navigation.
- Existing 254 tests must remain green.
- Production build must succeed; manual web regression + native device checks documented in Verify (native emulator/app requires Android SDK/Xcode, not available in this Linux environment).
