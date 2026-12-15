import { Injectable } from '@angular/core';
import { save } from '@tauri-apps/plugin-dialog';
import { writeFile } from '@tauri-apps/plugin-fs';
import { openPath } from '@tauri-apps/plugin-opener';

@Injectable({ providedIn: 'root' })
export class TauriDocumentService {
  async saveBlob(blob: Blob, fileName: string, openAfterSave = false): Promise<void> {
    const path = await save({
      defaultPath: fileName,
      filters: this.buildFilters(fileName),
    });
    if (!path) return;

    const data = await this.blobToBytes(blob);
    await writeFile(path, data);
    if (openAfterSave) {
      await openPath(path);
    }
  }

  private async blobToBytes(blob: Blob): Promise<Uint8Array> {
    if (typeof blob.arrayBuffer === 'function') {
      return new Uint8Array(await blob.arrayBuffer());
    }
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (!(reader.result instanceof ArrayBuffer)) {
          reject(new Error('Unable to read document blob'));
          return;
        }
        resolve(new Uint8Array(reader.result));
      };
      reader.onerror = () => reject(reader.error ?? new Error('Unable to read document blob'));
      reader.readAsArrayBuffer(blob);
    });
  }

  private buildFilters(fileName: string): { name: string; extensions: string[] }[] {
    const extension = fileName.split('.').pop()?.toLowerCase();
    if (!extension || extension === fileName.toLowerCase()) return [];
    return [{ name: extension.toUpperCase(), extensions: [extension] }];
  }
}
