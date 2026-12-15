import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FileDownloadService } from '@core/platform/file-download.service';
import { NativeDocumentService } from '@core/platform/native-document.service';
import { PlatformService } from '@core/platform/platform.service';

function configure(isNative: boolean): {
  service: FileDownloadService;
  shareBlob: ReturnType<typeof vi.fn>;
} {
  const shareBlob = vi.fn().mockResolvedValue(undefined);
  TestBed.configureTestingModule({
    providers: [
      { provide: PlatformService, useValue: { isNativePlatform: () => isNative } },
      { provide: NativeDocumentService, useValue: { shareBlob } },
    ],
  });
  return { service: TestBed.inject(FileDownloadService), shareBlob };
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
});
