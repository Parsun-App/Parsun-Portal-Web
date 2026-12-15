import { describe, expect, it, vi, beforeEach } from 'vitest';
import { Capacitor } from '@capacitor/core';
import { MOBILE_SHELL_OVERRIDE_KEY, PlatformService } from '@core/platform/platform.service';

describe('PlatformService', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('reports web platform by default', () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false);
    vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('web');
    const service = new PlatformService();

    expect(service.isNativePlatform()).toBe(false);
    expect(service.getPlatform()).toBe('web');
    expect(service.isAndroid()).toBe(false);
    expect(service.isIos()).toBe(false);
  });

  it('reports native android platform', () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('android');
    const service = new PlatformService();

    expect(service.isNativePlatform()).toBe(true);
    expect(service.isAndroid()).toBe(true);
    expect(service.isIos()).toBe(false);
    expect(service.useMobileShell()).toBe(true);
  });

  it('reports native ios platform', () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('ios');
    const service = new PlatformService();

    expect(service.isIos()).toBe(true);
    expect(service.isAndroid()).toBe(false);
  });

  it('enables the mobile shell override only when the dev flag is set', () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false);
    vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('web');

    expect(new PlatformService().useMobileShell()).toBe(false);

    localStorage.setItem(MOBILE_SHELL_OVERRIDE_KEY, 'true');

    expect(new PlatformService().useMobileShell()).toBe(true);
  });
});
