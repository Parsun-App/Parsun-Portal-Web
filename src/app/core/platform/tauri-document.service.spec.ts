import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { save } from '@tauri-apps/plugin-dialog';
import { writeFile } from '@tauri-apps/plugin-fs';
import { openPath } from '@tauri-apps/plugin-opener';
import { TauriDocumentService } from '@core/platform/tauri-document.service';

const encoder = new TextEncoder();

vi.mock('@tauri-apps/plugin-dialog', () => ({ save: vi.fn() }));
vi.mock('@tauri-apps/plugin-fs', () => ({ writeFile: vi.fn() }));
vi.mock('@tauri-apps/plugin-opener', () => ({ openPath: vi.fn() }));

describe('TauriDocumentService', () => {
  beforeEach(() => {
    vi.mocked(save).mockReset().mockResolvedValue('/home/user/documento.pdf');
    vi.mocked(writeFile).mockReset().mockResolvedValue(undefined);
    vi.mocked(openPath).mockReset().mockResolvedValue(undefined);
  });

  it('asks for a save path, writes the blob bytes and skips opening by default', async () => {
    const service = TestBed.inject(TauriDocumentService);
    const blob = new Blob(['pdf-content'], { type: 'application/pdf' });

    await service.saveBlob(blob, 'documento.pdf');

    expect(save).toHaveBeenCalledWith({
      defaultPath: 'documento.pdf',
      filters: [{ name: 'PDF', extensions: ['pdf'] }],
    });
    expect(writeFile).toHaveBeenCalledWith('/home/user/documento.pdf', expect.any(Uint8Array));
    const [, writtenData] = vi.mocked(writeFile).mock.calls[0] as [string, Uint8Array];
    expect(Array.from(writtenData)).toEqual(Array.from(encoder.encode('pdf-content')));
    expect(openPath).not.toHaveBeenCalled();
  });

  it('opens the saved file with the system viewer when requested', async () => {
    const service = TestBed.inject(TauriDocumentService);
    const blob = new Blob(['pdf-content'], { type: 'application/pdf' });

    await service.saveBlob(blob, 'documento.pdf', true);

    expect(openPath).toHaveBeenCalledWith('/home/user/documento.pdf');
  });

  it('does nothing when the user cancels the save dialog', async () => {
    vi.mocked(save).mockResolvedValue(null);
    const service = TestBed.inject(TauriDocumentService);

    await service.saveBlob(new Blob(['pdf']), 'documento.pdf');

    expect(writeFile).not.toHaveBeenCalled();
    expect(openPath).not.toHaveBeenCalled();
  });
});
