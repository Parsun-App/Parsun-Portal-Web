import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { finalize } from 'rxjs';
import { PdfViewerConfig, PdfViewerState } from '@core/pdf-viewer/models';
import { LoadingOverlayService } from '@core/loading/loading-overlay.service';
import { FileDownloadService } from '@core/platform/file-download.service';
import { PlatformService } from '@core/platform/platform.service';

const DEFAULT_FILE_NAME = 'documento.pdf';

@Injectable({ providedIn: 'root' })
export class PdfViewerService {
  private http = inject(HttpClient);
  private sanitizer = inject(DomSanitizer);
  private fileDownload = inject(FileDownloadService);
  private platform = inject(PlatformService);
  private loadingOverlay = inject(LoadingOverlayService);

  private blob: Blob | null = null;

  private state = signal<PdfViewerState>({
    visible: false,
    loading: false,
    error: null,
    pdfBlobUrl: null,
    config: null,
  });

  visible = computed(() => this.state().visible);
  loading = computed(() => this.state().loading);
  error = computed(() => this.state().error);
  config = computed(() => this.state().config);

  pdfSafeUrl = computed<SafeResourceUrl | null>(() => {
    const blobUrl = this.state().pdfBlobUrl;
    if (!blobUrl) return null;
    return this.sanitizer.bypassSecurityTrustResourceUrl(blobUrl);
  });

  open(config: PdfViewerConfig): void {
    this.cleanupBlobUrl();

    this.state.update((s) => ({
      ...s,
      visible: false,
      loading: true,
      error: null,
      config,
    }));

    let params = new HttpParams();
    if (config.params) {
      Object.entries(config.params).forEach(([key, value]) => {
        params = params.set(key, value);
      });
    }

    this.loadingOverlay.show();
    this.http
      .get(config.url, {
        params,
        responseType: 'blob',
        headers: { 'Accept-Language': 'es' },
      })
      .pipe(finalize(() => this.loadingOverlay.hide()))
      .subscribe({
        next: (blob) => {
          this.blob = blob;
          const blobUrl = URL.createObjectURL(blob);
          this.state.update((s) => ({
            ...s,
            visible: true,
            loading: false,
            pdfBlobUrl: blobUrl,
          }));
        },
        error: () => {
          this.state.update((s) => ({
            ...s,
            visible: true,
            loading: false,
            error: 'Error al cargar el documento PDF. Por favor, intente nuevamente.',
          }));
        },
      });
  }

  close(): void {
    this.cleanupBlobUrl();
    this.state.set({
      visible: false,
      loading: false,
      error: null,
      pdfBlobUrl: null,
      config: null,
    });
  }

  download(): void {
    if (!this.blob || !this.state().config) return;
    const fileName = this.state().config?.fileName || DEFAULT_FILE_NAME;
    void this.fileDownload.download(this.blob, fileName);
  }

  openInBrowser(): void {
    if (this.platform.isTauri()) {
      if (!this.blob || !this.state().config) return;
      const fileName = this.state().config?.fileName || DEFAULT_FILE_NAME;
      void this.fileDownload.openInSystemViewer(this.blob, fileName);
      return;
    }
    if (this.platform.isNativePlatform()) {
      this.download();
      return;
    }
    const blobUrl = this.state().pdfBlobUrl;
    if (!blobUrl) return;
    window.open(blobUrl, '_blank');
  }

  private cleanupBlobUrl(): void {
    const currentBlobUrl = this.state().pdfBlobUrl;
    if (currentBlobUrl) {
      URL.revokeObjectURL(currentBlobUrl);
    }
    this.blob = null;
  }
}
