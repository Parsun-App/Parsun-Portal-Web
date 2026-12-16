import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { ThemeService } from '@core/theme/theme.service';

describe('ThemeService', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('my-app-dark', 'ion-palette-dark');
    TestBed.resetTestingModule();
  });

  it('applies and persists dark mode for PrimeNG and Ionic', () => {
    const service = TestBed.inject(ThemeService);

    service.setDarkMode(true);

    expect(service.isDarkMode()).toBe(true);
    expect(document.documentElement.classList.contains('my-app-dark')).toBe(true);
    expect(document.documentElement.classList.contains('ion-palette-dark')).toBe(true);
    expect(localStorage.getItem('darkMode')).toBe('true');

    service.setDarkMode(false);

    expect(service.isDarkMode()).toBe(false);
    expect(document.documentElement.classList.contains('my-app-dark')).toBe(false);
    expect(document.documentElement.classList.contains('ion-palette-dark')).toBe(false);
    expect(localStorage.getItem('darkMode')).toBe('false');
  });
});
