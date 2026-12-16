import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { PdfViewerDialogComponent } from '@core/pdf-viewer/components/pdf-viewer-dialog/pdf-viewer-dialog.component';
import { PdfViewerService } from '@core/pdf-viewer/services';
import { PlatformService } from '@core/platform/platform.service';

function render(isTauri: boolean, isNative: boolean) {
  const pdfService = {
    visible: signal(true),
    loading: signal(false),
    error: signal<string | null>(null),
    config: signal({ title: 'Documento', fileName: 'doc.pdf' }),
    pdfSafeUrl: signal<SafeResourceUrl | null>(null),
    download: vi.fn(),
    openInBrowser: vi.fn(),
    close: vi.fn(),
  };
  TestBed.configureTestingModule({
    imports: [PdfViewerDialogComponent],
    providers: [
      { provide: PdfViewerService, useValue: pdfService },
      {
        provide: PlatformService,
        useValue: { isTauri: () => isTauri, isNativePlatform: () => isNative },
      },
    ],
  });
  const fixture: ComponentFixture<PdfViewerDialogComponent> =
    TestBed.createComponent(PdfViewerDialogComponent);
  pdfService.pdfSafeUrl.set(
    TestBed.inject(DomSanitizer).bypassSecurityTrustResourceUrl('blob:pdf'),
  );
  fixture.detectChanges();
  return { fixture, pdfService };
}

describe('PdfViewerDialogComponent', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    document.body.style.overflow = '';
  });

  it('uses the document-ready view instead of an iframe on Tauri desktop', () => {
    render(true, false);

    const text = document.body.textContent ?? '';
    expect(text).toContain('Documento listo');
    expect(document.body.querySelector('iframe')).toBeNull();
  });

  it('keeps the embedded iframe on web desktop', () => {
    render(false, false);

    expect(document.body.querySelector('iframe')).not.toBeNull();
  });

  it('delegates download and open actions to the PDF service', () => {
    const { fixture, pdfService } = render(true, false);

    fixture.componentInstance['onDownload']();
    fixture.componentInstance['onOpenInBrowser']();

    expect(pdfService.download).toHaveBeenCalledOnce();
    expect(pdfService.openInBrowser).toHaveBeenCalledOnce();
  });
});
