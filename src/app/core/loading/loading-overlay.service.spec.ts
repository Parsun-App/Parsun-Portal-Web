import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { LoadingOverlayService } from '@core/loading/loading-overlay.service';

describe('LoadingOverlayService', () => {
  let service: LoadingOverlayService;

  beforeEach(() => {
    TestBed.resetTestingModule();
    service = TestBed.inject(LoadingOverlayService);
  });

  it('tracks concurrent loading requests and never goes below zero', () => {
    expect(service.loading()).toBe(false);

    service.show();
    service.show();
    expect(service.loading()).toBe(true);

    service.hide();
    expect(service.loading()).toBe(true);

    service.hide();
    expect(service.loading()).toBe(false);

    service.hide();
    expect(service.loading()).toBe(false);
  });
});
