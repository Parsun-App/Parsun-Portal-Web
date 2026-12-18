import { Location } from '@angular/common';
import { clearNotificationFocusFromUrl } from '@shared/utils/notification-focus-url';

describe('clearNotificationFocusFromUrl', () => {
  it.each([
    ['/quotes?focus=q1&source=notification', '/quotes', 'source=notification'],
    ['/orders?campaign=spring&focus=o1', '/orders', 'campaign=spring'],
    ['/payments?focus=p1&tab=pending', '/payments', 'tab=pending'],
  ])('should remove focus and preserve other parameters for %s', (url, path, query) => {
    let currentUrl = url;
    const replaceStateMock = vi.fn((nextPath: string, nextQuery: string) => {
      currentUrl = nextQuery ? `${nextPath}?${nextQuery}` : nextPath;
    });
    const location = {
      path: vi.fn(() => currentUrl),
      replaceState: replaceStateMock,
    } as unknown as Location;

    clearNotificationFocusFromUrl(location);

    expect(replaceStateMock).toHaveBeenCalledWith(path, query);
    expect(location.path()).toBe(query ? `${path}?${query}` : path);
  });
});
