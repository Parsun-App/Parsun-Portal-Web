import { Injectable, inject } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { PlatformService } from '@core/platform/platform.service';

export const ACCESS_TOKEN_KEY = 'accessToken';
export const REFRESH_TOKEN_KEY = 'refreshToken';
export const CUSTOMER_KEY = 'customer';

export const AUTH_STORAGE_KEYS = [ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY, CUSTOMER_KEY] as const;

@Injectable({ providedIn: 'root' })
export class TokenStorageService {
  private readonly platform = inject(PlatformService);
  private readonly nativeCache = new Map<string, string>();

  async initialize(): Promise<void> {
    if (!this.platform.isNativePlatform()) return;

    const entries = await Promise.all(
      AUTH_STORAGE_KEYS.map(async (key) => {
        const { value } = await Preferences.get({ key });
        return [key, value] as const;
      }),
    );

    entries.forEach(([key, value]) => {
      if (value !== null) {
        this.nativeCache.set(key, value);
      }
    });
  }

  getItem(key: string): string | null {
    if (this.platform.isNativePlatform()) {
      return this.nativeCache.get(key) ?? null;
    }
    return this.getWebStorage()?.getItem(key) ?? null;
  }

  setItem(key: string, value: string): void {
    if (this.platform.isNativePlatform()) {
      this.nativeCache.set(key, value);
      void Preferences.set({ key, value });
      return;
    }
    this.getWebStorage()?.setItem(key, value);
  }

  removeItem(key: string): void {
    if (this.platform.isNativePlatform()) {
      this.nativeCache.delete(key);
      void Preferences.remove({ key });
      return;
    }
    this.getWebStorage()?.removeItem(key);
  }

  private getWebStorage(): Storage | null {
    return typeof localStorage === 'undefined' ? null : localStorage;
  }
}
