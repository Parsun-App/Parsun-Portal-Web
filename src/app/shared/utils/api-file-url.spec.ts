import { describe, expect, it } from 'vite-plus/test';
import { buildApiFileUrl } from '@shared/utils/api-file-url';

describe('buildApiFileUrl', () => {
  it('returns null when there is no photo', () => {
    expect(buildApiFileUrl(null)).toBeNull();
  });

  it('builds the file URL from the API base URL', () => {
    expect(buildApiFileUrl('products/photo.jpg')).toBe('/api/files/products/photo.jpg');
  });
});
