import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { Preferences } from '@capacitor/preferences';
import { PlatformService } from '@core/platform/platform.service';
import {
  ACCESS_TOKEN_KEY,
  CUSTOMER_KEY,
  REFRESH_TOKEN_KEY,
  TokenStorageService,
} from '@core/storage/token-storage.service';

vi.mock('@capacitor/preferences', () => ({
  Preferences: {
    get: vi.fn(),
    set: vi.fn(),
    remove: vi.fn(),
  },
}));

const preferencesMock = Preferences as unknown as {
  get: ReturnType<typeof vi.fn>;
  set: ReturnType<typeof vi.fn>;
  remove: ReturnType<typeof vi.fn>;
};

function configure(isNative: boolean): TokenStorageService {
  TestBed.configureTestingModule({
    providers: [{ provide: PlatformService, useValue: { isNativePlatform: () => isNative } }],
  });
  return TestBed.inject(TokenStorageService);
}

describe('TokenStorageService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
    preferencesMock.get.mockReset().mockResolvedValue({ value: null });
    preferencesMock.set.mockReset();
    preferencesMock.remove.mockReset();
  });

  it('reads and writes localStorage on web', async () => {
    const service = configure(false);
    await service.initialize();

    service.setItem(ACCESS_TOKEN_KEY, 'token-1');
    expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBe('token-1');
    expect(service.getItem(ACCESS_TOKEN_KEY)).toBe('token-1');

    service.removeItem(ACCESS_TOKEN_KEY);
    expect(service.getItem(ACCESS_TOKEN_KEY)).toBeNull();
    expect(preferencesMock.get).not.toHaveBeenCalled();
  });

  it('hydrates the native cache from Preferences before bootstrap', async () => {
    preferencesMock.get.mockImplementation(async ({ key }: { key: string }) => {
      const values: Record<string, string> = {
        [ACCESS_TOKEN_KEY]: 'native-access',
        [REFRESH_TOKEN_KEY]: 'native-refresh',
        [CUSTOMER_KEY]: '{"id":"c1"}',
      };
      return { value: values[key] ?? null };
    });
    const service = configure(true);

    await service.initialize();

    expect(service.getItem(ACCESS_TOKEN_KEY)).toBe('native-access');
    expect(service.getItem(REFRESH_TOKEN_KEY)).toBe('native-refresh');
    expect(service.getItem(CUSTOMER_KEY)).toBe('{"id":"c1"}');
    expect(preferencesMock.get).toHaveBeenCalledTimes(3);
  });

  it('persists native writes through Preferences and keeps the cache in sync', async () => {
    const service = configure(true);
    await service.initialize();

    service.setItem(ACCESS_TOKEN_KEY, 'new-token');
    expect(service.getItem(ACCESS_TOKEN_KEY)).toBe('new-token');
    expect(preferencesMock.set).toHaveBeenCalledWith({
      key: ACCESS_TOKEN_KEY,
      value: 'new-token',
    });

    service.removeItem(ACCESS_TOKEN_KEY);
    expect(service.getItem(ACCESS_TOKEN_KEY)).toBeNull();
    expect(preferencesMock.remove).toHaveBeenCalledWith({ key: ACCESS_TOKEN_KEY });
  });
});
