import { Injectable, inject } from '@angular/core';
import { PlatformService } from '@core/platform/platform.service';
import { NativeDocumentService } from '@core/platform/native-document.service';
import { TauriDocumentService } from '@core/platform/tauri-document.service';

@Injectable({ providedIn: 'root' })
export class FileDownloadService {
  private readonly platform = inject(PlatformService);
  private readonly nativeDocument = inject(NativeDocumentService);
  private readonly tauriDocument = inject(TauriDocumentService);

  async download(blob: Blob, fileName: string): Promise<void> {
    if (this.platform.isTauri()) {
      await this.tauriDocument.saveBlob(blob, fileName);
      return;
    }
    if (this.platform.isNativePlatform()) {
      await this.nativeDocument.shareBlob(blob, fileName);
      return;
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async openInSystemViewer(blob: Blob, fileName: string): Promise<void> {
    if (this.platform.isTauri()) {
      await this.tauriDocument.saveBlob(blob, fileName, true);
      return;
    }
    await this.download(blob, fileName);
  }
}
