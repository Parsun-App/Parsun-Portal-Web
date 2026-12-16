import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { NativeDocumentService } from '@core/platform/native-document.service';

vi.mock('@capacitor/filesystem', () => ({
  Directory: { Cache: 'CACHE' },
  Filesystem: { writeFile: vi.fn() },
}));

vi.mock('@capacitor/share', () => ({
  Share: { share: vi.fn() },
}));

const filesystemMock = Filesystem as unknown as {
  writeFile: ReturnType<typeof vi.fn>;
};
const shareMock = Share as unknown as {
  share: ReturnType<typeof vi.fn>;
};

describe('NativeDocumentService', () => {
  beforeEach(() => {
    filesystemMock.writeFile.mockReset().mockResolvedValue({ uri: 'file:///cache/doc.pdf' });
    shareMock.share.mockReset().mockResolvedValue({});
  });

  it('writes the blob to cache as base64 and opens the native share sheet', async () => {
    const service = TestBed.inject(NativeDocumentService);
    const blob = new Blob(['pdf-content'], { type: 'application/pdf' });

    await service.shareBlob(blob, 'documento.pdf');

    expect(filesystemMock.writeFile).toHaveBeenCalledWith({
      path: 'documento.pdf',
      data: Buffer.from('pdf-content').toString('base64'),
      directory: Directory.Cache,
      recursive: true,
    });
    expect(shareMock.share).toHaveBeenCalledWith({
      title: 'documento.pdf',
      files: ['file:///cache/doc.pdf'],
      dialogTitle: 'Compartir documento',
    });
  });
});
