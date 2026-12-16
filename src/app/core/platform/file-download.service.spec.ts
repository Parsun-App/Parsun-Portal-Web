import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { FileDownloadService } from '@core/platform/file-download.service';
import { NativeDocumentService } from '@core/platform/native-document.service';
import { PlatformService } from '@core/platform/platform.service';
import { TauriDocumentService } from '@core/platform/tauri-document.service';

function configure(
  isNative: boolean,
  isTauri = false,
): {
  service: FileDownloadService;
  shareBlob: ReturnType<typeof vi.fn>;
  saveBlob: ReturnType<typeof vi.fn>;
} {
  const shareBlob = vi.fn().mockResolvedValue(undefined);
  const saveBlob = vi.fn().mockResolvedValue(undefined);
  TestBed.configureTestingModule({
    providers: [
      {
        provide: PlatformService,
        useValue: { isNativePlatform: () => isNative, isTauri: () => isTauri },
      },
      { provide: NativeDocumentService, useValue: { shareBlob } },
      { provide: TauriDocumentService, useValue: { saveBlob } },
    ],
  });
  return { service: TestBed.inject(FileDownloadService), shareBlob, saveBlob };
}

describe('FileDownloadService', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  it('downloads through an anchor element on web', async () => {
    const { service, shareBlob } = configure(false);
    const blob = new Blob(['pdf']);
    const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-url');
    const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    await service.download(blob, 'catalogo.pdf');

    expect(createObjectURL).toHaveBeenCalledWith(blob);
    expect(click).toHaveBeenCalledOnce();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
    expect(shareBlob).not.toHaveBeenCalled();
  });

  it('delegates to the native document service on native platforms', async () => {
    const { service, shareBlob } = configure(true);
    const blob = new Blob(['pdf']);
    const createObjectURL = vi.spyOn(URL, 'createObjectURL');

    await service.download(blob, 'catalogo.pdf');

    expect(shareBlob).toHaveBeenCalledWith(blob, 'catalogo.pdf');
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it('delegates to the Tauri document service on desktop', async () => {
    const { service, saveBlob, shareBlob } = configure(false, true);
    const blob = new Blob(['pdf']);
    const createObjectURL = vi.spyOn(URL, 'createObjectURL');

    await service.download(blob, 'catalogo.pdf');

    expect(saveBlob).toHaveBeenCalledWith(blob, 'catalogo.pdf');
    expect(shareBlob).not.toHaveBeenCalled();
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it('opens the saved document in the system viewer on Tauri', async () => {
    const { service, saveBlob } = configure(false, true);
    const blob = new Blob(['pdf']);

    await service.openInSystemViewer(blob, 'catalogo.pdf');

    expect(saveBlob).toHaveBeenCalledWith(blob, 'catalogo.pdf', true);
  });
});
