# Spec: Portal Mobile Ionic + Capacitor

## Capability: Dual web and native target

### Scenario: Web build remains unchanged

- Given the app is built with the production configuration and served by the existing Docker image
- When a user opens the portal in a desktop browser
- Then the existing desktop layout (header, sidebar, PrimeNG UI) is rendered
- And no Ionic mobile shell is shown

### Scenario: Native app uses the Ionic mobile shell

- Given the app is running inside a Capacitor native container
- When the authenticated user enters the portal
- Then the shell renders an Ionic header with an avatar profile popover, a content area, and bottom navigation
- And the profile popover exposes profile, theme toggle, and logout
- And the bottom navigation exposes the five primary portal sections
- And the root component wraps the app in `ion-app`

### Scenario: Dev-only mobile shell preview in browser

- Given the app is running in development mode
- When `portal.mobileShell` is `true` in localStorage
- Then the mobile shell is rendered in the browser for manual verification
- And in production builds this override has no effect

## Capability: Native-safe authentication storage

### Scenario: Reading and writing tokens on web

- Given the app runs on the web platform
- When authentication stores or clears a session
- Then tokens and customer data are read/written from localStorage as before

### Scenario: Reading and writing tokens on native

- Given the app runs on a native platform
- When the app initializes before bootstrap
- Then stored values are loaded from Capacitor Preferences into memory
- And synchronous reads return the cached values
- And writes update the cache and persist asynchronously

## Capability: Native-safe documents and assets

### Scenario: Downloading a PDF on web

- Given a PDF blob is loaded in the web app
- When the user downloads it
- Then the browser anchor download path is used

### Scenario: Downloading or opening a PDF on native

- Given a PDF blob is loaded in the native app
- When the user downloads or opens the document
- Then the file is written to the cache directory with Capacitor Filesystem
- And the native share sheet is opened with Capacitor Share

### Scenario: Product images resolve to an absolute API URL

- Given a product has a photo path
- When the UI builds the image URL
- Then the URL is `${environment.apiUrl}/files/{photo}`
- And in development it equals `/api/files/{photo}` (existing behavior)

### Scenario: Notification WebSocket on native

- Given the app runs natively with an absolute `environment.apiUrl`
- When the notification service connects
- Then the broker URL is derived from the API host with `ws:` or `wss:`
- And the token is read through the authentication service

## Capability: Offline-ready styling

### Scenario: Icons available without network

- Given the app starts without internet connectivity
- When the UI renders PrimeIcons
- Then icon fonts are bundled by the build and no external CDN request is required

### Scenario: Safe areas on notched devices

- Given the app runs on a device with a notch or home indicator
- When the Ionic shell renders
- Then the viewport uses `viewport-fit=cover` and content respects safe-area insets
