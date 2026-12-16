import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { LoadingOverlayComponent } from '@core/loading/loading-overlay.component';
import { LoadingOverlayService } from '@core/loading/loading-overlay.service';

describe('LoadingOverlayComponent', () => {
  let fixture: ComponentFixture<LoadingOverlayComponent>;
  let service: LoadingOverlayService;

  beforeEach(() => {
    TestBed.resetTestingModule();
    fixture = TestBed.createComponent(LoadingOverlayComponent);
    service = TestBed.inject(LoadingOverlayService);
  });

  it('renders a single centered loading spinner only while loading', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.loading-overlay')).toBeNull();

    service.show();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.loading-overlay')).toBeTruthy();
    expect(fixture.nativeElement.querySelectorAll('.loading-spinner')).toHaveLength(1);

    service.hide();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.loading-overlay')).toBeNull();
  });
});
