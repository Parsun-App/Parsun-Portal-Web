import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { environment } from '@env/environment';

export const MOBILE_SHELL_OVERRIDE_KEY = 'portal.mobileShell';

@Injectable({ providedIn: 'root' })
export class PlatformService {
  private readonly native = Capacitor.isNativePlatform();
  private readonly currentPlatform = Capacitor.getPlatform();

  isNativePlatform(): boolean {
    return this.native;
  }

  isAndroid(): boolean {
    return this.currentPlatform === 'android';
  }

  isIos(): boolean {
    return this.currentPlatform === 'ios';
  }

  getPlatform(): string {
    return this.currentPlatform;
  }

  useMobileShell(): boolean {
    if (this.native) return true;
    if (environment.production) return false;
    return this.readMobileShellOverride();
  }

  private readMobileShellOverride(): boolean {
    try {
      return localStorage.getItem(MOBILE_SHELL_OVERRIDE_KEY) === 'true';
    } catch {
      return false;
    }
  }
}
