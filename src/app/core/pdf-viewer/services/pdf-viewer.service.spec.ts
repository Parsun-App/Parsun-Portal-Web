import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PdfViewerService } from '@core/pdf-viewer/services/pdf-viewer.service';
import { FileDownloadService } from '@core/platform/file-download.service';
import { PlatformService } from '@core/platform/platform.service';

function configure(isNative: boolean): {
  service: PdfViewerService;
  http: HttpTestingController;
  downloadBlob: ReturnType<typeof vi.fn>;
} {
  const downloadBlob = vi.fn().mockResolvedValue(undefined);
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: PlatformService, useValue: { isNativePlatform: () => isNative } },
      { provide: FileDownloadService, useValue: { download: downloadBlob } },
    ],
  });
  return {
    service: TestBed.inject(PdfViewerService),
    http: TestBed.inject(HttpTestingController),
    downloadBlob,
  };
}

describe('PdfViewerService', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  it('delegates document downloads to the file download service', () => {
    const { service, http, downloadBlob } = configure(false);
    const blob = new Blob(['pdf'], { type: 'application/pdf' });

    service.open({
      url: '/api/portal/products/catalog/pdf',
      title: 'Catalogo',
      fileName: 'catalogo.pdf',
    });
    http.expectOne('/api/portal/products/catalog/pdf').flush(blob);

    service.download();

    expect(downloadBlob).toHaveBeenCalledWith(blob, 'catalogo.pdf');
  });

  it('uses the native download path when opening in browser on native', () => {
    const { service, http, downloadBlob } = configure(true);
    const blob = new Blob(['pdf'], { type: 'application/pdf' });
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);

    service.open({ url: '/api/pdf', title: 'Documento', fileName: 'doc.pdf' });
    http.expectOne('/api/pdf').flush(blob);

    service.openInBrowser();

    expect(downloadBlob).toHaveBeenCalledWith(blob, 'doc.pdf');
    expect(open).not.toHaveBeenCalled();
  });

  it('opens the blob URL in a browser tab on web', () => {
    const { service, http, downloadBlob } = configure(false);
    const blob = new Blob(['pdf'], { type: 'application/pdf' });
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);

    service.open({ url: '/api/pdf', title: 'Documento', fileName: 'doc.pdf' });
    http.expectOne('/api/pdf').flush(blob);

    service.openInBrowser();

    expect(open).toHaveBeenCalledWith('blob:mock-url', '_blank');
    expect(downloadBlob).not.toHaveBeenCalled();
  });
});
