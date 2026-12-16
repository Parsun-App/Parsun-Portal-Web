import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MessageService } from 'primeng/api';
import { of, Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { MOBILE_SHELL_OVERRIDE_KEY } from '@core/platform/platform.service';
import { PortalLayoutComponent } from '@core/layouts/portal-layout.component';
import { AuthService } from '@features/auth/services/application/auth.service';
import {
  NotificationApiService,
  AppNotification,
} from '@core/notifications/services/api/notification-api.service';
import { NotificationDestinationResolver } from '@core/notifications/services/navigation/notification-destination.resolver';
import { NotificationWebSocketService } from '@core/notifications/services/websocket/notification-websocket.service';

describe('PortalLayoutComponent', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [PortalLayoutComponent],
      providers: [
        provideRouter([]),
        MessageService,
        {
          provide: AuthService,
          useValue: { logout: vi.fn(), accessToken: signal(null), currentUser: signal(null) },
        },
        {
          provide: NotificationApiService,
          useValue: { getUnreadCount: vi.fn(() => of({ count: 0 })), list: vi.fn(() => of([])) },
        },
        {
          provide: NotificationWebSocketService,
          useValue: { connect: vi.fn(), notification$: new Subject<AppNotification>() },
        },
        { provide: NotificationDestinationResolver, useValue: {} },
      ],
    });
  });

  it('creates the authenticated desktop shell by default', () => {
    const fixture = TestBed.createComponent(PortalLayoutComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
    expect(fixture.nativeElement.querySelector('app-sidebar')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('app-mobile-portal-layout')).toBeNull();
  });

  it('renders the Ionic mobile shell when the dev override is enabled', () => {
    localStorage.setItem(MOBILE_SHELL_OVERRIDE_KEY, 'true');
    const fixture = TestBed.createComponent(PortalLayoutComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-mobile-portal-layout')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('app-sidebar')).toBeNull();
  });
});
