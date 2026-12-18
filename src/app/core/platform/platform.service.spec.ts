import { describe, expect, it, vi, beforeEach } from 'vite-plus/test';
import { Capacitor } from '@capacitor/core';
import { isTauri } from '@tauri-apps/api/core';
import { MOBILE_SHELL_OVERRIDE_KEY, PlatformService } from '@core/platform/platform.service';

vi.mock('@tauri-apps/api/core', () => ({ isTauri: vi.fn(() => false) }));

describe('PlatformService', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    vi.mocked(isTauri).mockReturnValue(false);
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

  it('reports Tauri desktop and keeps the desktop shell even with the dev override', () => {
    vi.mocked(isTauri).mockReturnValue(true);
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false);
    vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('web');
    localStorage.setItem(MOBILE_SHELL_OVERRIDE_KEY, 'true');

    const service = new PlatformService();

    expect(service.isTauri()).toBe(true);
    expect(service.useMobileShell()).toBe(false);
  });

  it('enables the mobile shell override only when the dev flag is set', () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false);
    vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('web');

    expect(new PlatformService().useMobileShell()).toBe(false);

    localStorage.setItem(MOBILE_SHELL_OVERRIDE_KEY, 'true');

    expect(new PlatformService().useMobileShell()).toBe(true);
  });
});
