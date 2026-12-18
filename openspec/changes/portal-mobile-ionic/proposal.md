# Proposal: Portal Mobile Ionic + Capacitor

## Intent

Ship the customer portal as a native mobile application (Android and iOS) using Ionic Framework and Capacitor, reusing the existing Angular 21 codebase, while keeping the current web deployment working unchanged from the same source tree.

## Why

- Customers need the portal on their phones with a native installable app, not only a browser tab.
- The codebase is Angular 21 standalone with lazy feature routes and almost all business logic framework-agnostic; a full rewrite is unnecessary.
- Capacitor wraps the existing browser build, so one codebase can serve web, Android, and iOS.

## Scope

In scope:

- Add Ionic Angular and Capacitor dependencies, configuration, and native platform projects.
- Enable Ionic providers and global styles without changing the desktop web layout.
- Mobile shell (`ion-menu`, `ion-header`, `ion-content`, bottom navigation) used on native platforms, with a dev-only browser override for manual verification.
- Platform abstraction service and token storage adapter (localStorage on web, Capacitor Preferences with in-memory cache on native, initialized before bootstrap).
- Native-aware PDF/document handling (Filesystem + Share on native, blob/anchor/window.open on web) and dashboard catalog download.
- Native-safe WebSocket URL and token access.
- Absolute `/api/files` asset URLs derived from `environment.apiUrl`.
- Bundle PrimeIcons locally instead of loading from a CDN (offline native requirement).
- Viewport safe-area support, scripts, docs, and tests.

Out of scope:

- Backend CORS changes in `parsun-api` (documented as a required companion change).
- Full visual redesign of every feature page; existing PrimeNG pages remain functional inside the Ionic shell.
- Camera/gallery upload integration for payment receipts (follow-up).
- Push notifications, app store signing, and CI pipelines for stores.

## Risks

- Backend must allow Capacitor origins (`capacitor://localhost`, `http://localhost`) or the native app cannot call the API; needs a coordinated `parsun-api` change.
- Ionic CSS and Tailwind/PrimeNG layers could affect web visuals; web regression must be checked manually.
- Native builds require Android SDK and, for iOS, macOS with Xcode; cannot be fully verified in the current Linux environment.
- Capacitor Preferences is not encrypted storage; secure Keychain/Keystore storage is a documented follow-up.

## Rollback

Remove the Capacitor native folders and config, revert the package.json dependencies, and revert the Ionic providers/layout switcher. The web path is preserved throughout, so reverting the commit restores the previous state without data migration.
