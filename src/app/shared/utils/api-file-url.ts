import { environment } from '@env/environment';

export function buildApiFileUrl(photo: string | null): string | null {
  if (!photo) return null;
  const baseUrl = environment.apiUrl.endsWith('/')
    ? environment.apiUrl.slice(0, -1)
    : environment.apiUrl;
  return `${baseUrl}/files/${photo}`;
}
