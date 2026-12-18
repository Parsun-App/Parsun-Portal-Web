# Tasks: Portal Mobile Ionic + Capacitor

1. [x] Add Ionic/Capacitor dependencies, `capacitor.config.ts`, scripts, and `.gitignore` entries.
2. [x] Configure Ionic providers and routing strategy in `app.config.ts`; conditional `ion-app` in `AppComponent`.
3. [x] Import Ionic global CSS, PrimeIcons from package, and viewport-fit=cover in `index.html`.
4. [x] Implement `PlatformService` and `TokenStorageService` (web localStorage / native Preferences + cache), wire `provideAppInitializer`, and refactor `AuthService` + WebSocket token access.
5. [x] Extract `ThemeService` and refactor `HeaderComponent` to use it.
6. [x] Create shared portal navigation items and `MobilePortalLayoutComponent` with Ionic menu/header/content/footer; switch layout in `PortalLayoutComponent` based on platform.
7. [x] Implement `NativeDocumentService` and `FileDownloadService`; update `PdfViewerService`, `PdfViewerDialogComponent`, and dashboard catalog download.
8. [x] Add `buildApiFileUrl` utility and update product image URL builders.
9. [x] Add native platform projects with Capacitor CLI (`android`, `ios` with SPM).
10. [x] Add/update unit tests; keep the full Vitest suite green.
11. [x] Update README/docs with mobile build and run instructions.
12. [x] Run verification: tests, production build, mobile shell web smoke check; document native limitations.
