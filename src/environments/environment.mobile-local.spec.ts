import { describe, expect, it } from 'vite-plus/test';
import { environment } from './environment.mobile-local';

describe('mobile local environment', () => {
  it('targets the local API forwarded through adb reverse', () => {
    expect(environment.apiUrl).toBe('http://localhost:8080/api');
    expect(environment.production).toBe(false);
  });
});
