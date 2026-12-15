import { Injectable, inject } from '@angular/core';
import { PlatformService } from '@core/platform/platform.service';
import { NativeDocumentService } from '@core/platform/native-document.service';

@Injectable({ providedIn: 'root' })
export class FileDownloadService {
  private readonly platform = inject(PlatformService);
  private readonly nativeDocument = inject(NativeDocumentService);

  async download(blob: Blob, fileName: string): Promise<void> {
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
}
