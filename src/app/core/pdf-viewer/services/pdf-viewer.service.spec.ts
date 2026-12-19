import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { PdfViewerService } from '@core/pdf-viewer/services/pdf-viewer.service';
import { LoadingOverlayService } from '@core/loading/loading-overlay.service';
import { FileDownloadService } from '@core/platform/file-download.service';
import { PlatformService } from '@core/platform/platform.service';

function configure(
  isNative: boolean,
  isTauri = false,
): {
  service: PdfViewerService;
  http: HttpTestingController;
  downloadBlob: ReturnType<typeof vi.fn>;
  openInSystemViewer: ReturnType<typeof vi.fn>;
} {
  const downloadBlob = vi.fn().mockResolvedValue(undefined);
  const openInSystemViewer = vi.fn().mockResolvedValue(undefined);
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(withXhr()),
      provideHttpClientTesting(),
      {
        provide: PlatformService,
        useValue: { isNativePlatform: () => isNative, isTauri: () => isTauri },
      },
      { provide: FileDownloadService, useValue: { download: downloadBlob, openInSystemViewer } },
    ],
  });
  return {
    service: TestBed.inject(PdfViewerService),
    http: TestBed.inject(HttpTestingController),
    downloadBlob,
    openInSystemViewer,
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

  it('requests PDF documents in Spanish', () => {
    const { service, http } = configure(false);
    const blob = new Blob(['pdf'], { type: 'application/pdf' });

    service.open({ url: '/api/pdf', title: 'Documento', fileName: 'doc.pdf' });
    const request = http.expectOne('/api/pdf');
    expect(request.request.headers.get('Accept-Language')).toBe('es');
    request.flush(blob);
  });

  it('keeps the dialog hidden until the PDF blob finishes loading', () => {
    const { service, http } = configure(false);
    const blob = new Blob(['pdf'], { type: 'application/pdf' });

    const overlay = TestBed.inject(LoadingOverlayService);
    service.open({ url: '/api/pdf', title: 'Documento', fileName: 'doc.pdf' });
    expect(service.visible()).toBe(false);
    expect(overlay.loading()).toBe(true);

    http.expectOne('/api/pdf').flush(blob);
    expect(service.visible()).toBe(true);
    expect(overlay.loading()).toBe(false);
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

  it('opens the saved document with the system viewer on Tauri desktop', () => {
    const { service, http, downloadBlob, openInSystemViewer } = configure(false, true);
    const blob = new Blob(['pdf'], { type: 'application/pdf' });
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);

    service.open({ url: '/api/pdf', title: 'Documento', fileName: 'doc.pdf' });
    http.expectOne('/api/pdf').flush(blob);

    service.openInBrowser();

    expect(openInSystemViewer).toHaveBeenCalledWith(blob, 'doc.pdf');
    expect(downloadBlob).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
  });

  it('opens the blob URL in a browser tab on web', () => {
    const { service, http, downloadBlob } = configure(false);
    const blob = new Blob(['pdf'], { type: 'application/pdf' });
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-url');

    service.open({ url: '/api/pdf', title: 'Documento', fileName: 'doc.pdf' });
    http.expectOne('/api/pdf').flush(blob);

    service.openInBrowser();

    expect(open).toHaveBeenCalledWith('blob:mock-url', '_blank');
    expect(downloadBlob).not.toHaveBeenCalled();
  });
});
