# Mobile App (Ionic + Capacitor)

The portal runs from a single Angular codebase as both a web application and a native mobile app (Android/iOS). Capacitor wraps the production web build; Ionic provides the native mobile shell and navigation.

## Architecture

| Concern             | Web                                | Native                                                                           |
| ------------------- | ---------------------------------- | -------------------------------------------------------------------------------- |
| Shell               | Desktop header + sidebar           | Ionic header with avatar profile popover, content, footer with bottom navigation |
| Token storage       | `localStorage`                     | Capacitor Preferences (hydrated before bootstrap)                                |
| PDF download / open | Blob URL, anchor download, new tab | Filesystem cache + native share sheet                                            |
| Asset URLs          | `${apiUrl}/files/...`              | `${apiUrl}/files/...` (absolute production API URL)                              |
| WebSocket           | Derived from `apiUrl` origin       | Derived from absolute production `apiUrl` origin                                 |
| Icons               | Bundled PrimeIcons                 | Bundled PrimeIcons                                                               |

Key files:

- `capacitor.config.ts`
- `src/app/core/platform/platform.service.ts`
- `src/app/core/storage/token-storage.service.ts`
- `src/app/core/platform/file-download.service.ts`
- `src/app/core/platform/native-document.service.ts`
- `src/app/core/layouts/mobile/portal-mobile-layout.component.ts`

## Build and sync

```bash
bun install

# Web production build (same output used by Capacitor)
bun run build:mobile

# Copy web build and plugins into native projects
bun run cap:sync
```

The Capacitor `webDir` is `dist/parsun-portal-web/browser`.

## Run on a device or emulator

Android (requires Android SDK; set `ANDROID_HOME` or `android/local.properties`):

```bash
bun run build:mobile
bun run cap:sync
cd android && ./gradlew assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk

# or let Capacitor build, install and launch
bun run android
# or open Android Studio
bun run cap:open:android
```

Headless emulator example:

```bash
avdmanager create avd -n parsun-pixel -k "system-images;android-37.0;google_apis;x86_64" -d pixel_7
emulator -avd parsun-pixel -no-window -no-audio -no-boot-anim -gpu swiftshader_indirect
```

iOS (requires macOS with Xcode):

```bash
bun run ios
# or open the Xcode workspace
bun run cap:open:ios
```

The iOS project uses Swift Package Manager (`Package.swift`), so CocoaPods is not required.

## Test against the local backend (Android)

The `mobile-local` Angular configuration uses `http://localhost:8080/api` and the `CAPACITOR_LOCAL_DEV=true` Capacitor flag switches the Android WebView scheme to `http` and enables cleartext traffic for local development only.

```bash
# 1. Keep the local API running on port 8080
# 2. Forward the Android device/emulator port to the host
adb reverse tcp:8080 tcp:8080

# 3. Build and sync the local-targeted web build
bun run build:mobile:local
bun run cap:sync:local

# 4. Build, install and launch
cd android && ./gradlew assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n com.parsun.portal/.MainActivity
```

Local API CORS must allow `http://localhost` (Android local mode origin) and the backend must be listening on port 8080. For a physical device over Wi-Fi instead of `adb reverse`, change `apiUrl` in `src/environments/environment.mobile-local.ts` to the host LAN IP (for example `http://192.168.1.37:8080/api`).

Restore the production native configuration before building a release:

```bash
bun run build:mobile
bun run cap:sync
```

`cap:sync` with the default configuration reverts the cleartext network security config and sets the WebView scheme back to `https`.

## Preview the mobile shell in a browser

In development mode, set the override flag and reload:

```js
localStorage.setItem('portal.mobileShell', 'true');
location.reload();
```

To return to the desktop web layout:

```js
localStorage.removeItem('portal.mobileShell');
location.reload();
```

The override is ignored in production builds.

## Platform notes

- Native builds must use the production environment (`environment.prod.ts`) so `apiUrl` is an absolute HTTPS URL; there is no dev proxy inside the WebView.
- `parsun-api` must allow the Capacitor origins in CORS (`capacitor://localhost` on iOS, `http://localhost` / `https://localhost` on Android) in addition to the web origin, in every deployed environment (local and production). Android uses `https://localhost` because `server.androidScheme` is `https`.
- Ionic global CSS is imported into the `base` layer so PrimeNG component styles (`primeng` layer) and Tailwind utilities keep winning over Ionic resets.
- `@capacitor/preferences` is used as the first storage adapter; it is not encrypted. Move to a Keychain/Keystore-backed plugin before storing long-lived sensitive tokens on shared devices.
- Camera/gallery upload for payment receipts is not wired yet; the existing file inputs continue to work where the WebView provides a picker.

## Verification

```bash
bun run test:run
bun run build
bun run format:check
```

Native manual checklist:

- Login and session persistence after closing and reopening the app.
- Navigation through menu and bottom tabs, Android back button.
- Dashboard, products, quotes, orders, invoices, payments, profile.
- Product images load from the API.
- Catalog PDF download and open/share.
- Notification WebSocket connection and reconnect after background.
- Dark mode, safe areas, virtual keyboard, rotation.
- Error, loading, and empty states with slow or offline network.
