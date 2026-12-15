import { Injectable, PLATFORM_ID, afterNextRender, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export const DARK_MODE_CLASS = 'my-app-dark';
export const IONIC_DARK_MODE_CLASS = 'ion-palette-dark';
const DARK_MODE_KEY = 'darkMode';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  readonly isDarkMode = signal(false);

  constructor() {
    afterNextRender(() => {
      const dark = this.readStoredDarkMode();
      this.isDarkMode.set(dark);
      this.applyDarkModeClass(dark);
    });
  }

  setDarkMode(enabled: boolean): void {
    this.isDarkMode.set(enabled);
    this.applyDarkModeClass(enabled);
    if (this.isBrowser) {
      localStorage.setItem(DARK_MODE_KEY, String(enabled));
    }
  }

  private applyDarkModeClass(enabled: boolean): void {
    if (!this.isBrowser) return;
    document.documentElement.classList.toggle(DARK_MODE_CLASS, enabled);
    document.documentElement.classList.toggle(IONIC_DARK_MODE_CLASS, enabled);
  }

  private readStoredDarkMode(): boolean {
    if (!this.isBrowser) return false;
    const stored = localStorage.getItem(DARK_MODE_KEY);
    if (stored !== null) return stored === 'true';
    return document.documentElement.classList.contains(DARK_MODE_CLASS);
  }
}
