import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { of, Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { MobilePortalLayoutComponent } from '@core/layouts/mobile/portal-mobile-layout.component';
import {
  NotificationApiService,
  AppNotification,
} from '@core/notifications/services/api/notification-api.service';
import { NotificationDestinationResolver } from '@core/notifications/services/navigation/notification-destination.resolver';
import { NotificationWebSocketService } from '@core/notifications/services/websocket/notification-websocket.service';
import { ThemeService } from '@core/theme/theme.service';
import { AuthService } from '@features/auth/services/application/auth.service';

describe('MobilePortalLayoutComponent', () => {
  const logout = vi.fn();
  const setDarkMode = vi.fn();

  beforeEach(() => {
    logout.mockReset();
    setDarkMode.mockReset();
    TestBed.configureTestingModule({
      imports: [MobilePortalLayoutComponent],
      providers: [
        provideRouter([]),
        MessageService,
        {
          provide: AuthService,
          useValue: {
            logout,
            currentUser: signal({ legalName: 'Inversiones Global S.A.', rif: 'J-99999999-9' }),
          },
        },
        {
          provide: ThemeService,
          useValue: { isDarkMode: signal(false), setDarkMode },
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

  it('exposes six bottom tabs including quotes without the side menu', () => {
    const fixture = TestBed.createComponent(MobilePortalLayoutComponent).componentInstance;

    expect(fixture.bottomNavItems.length).toBe(6);
    expect(fixture.bottomNavItems.map((item) => item.label)).toEqual([
      'Dashboard',
      'Productos',
      'Presupuestos',
      'Pedidos',
      'Facturas',
      'Pagos',
    ]);
  });

  it('renders the brand logo in the header without a side menu', () => {
    const fixture = TestBed.createComponent(MobilePortalLayoutComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.mobile-header-logo')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('ion-menu')).toBeNull();
  });

  it('builds the avatar initials from the customer legal name', () => {
    const component = TestBed.createComponent(MobilePortalLayoutComponent).componentInstance;

    expect(component.initials()).toBe('IG');
  });

  it('logs out from the profile popover', () => {
    const component = TestBed.createComponent(MobilePortalLayoutComponent).componentInstance;

    component.logout();

    expect(logout).toHaveBeenCalledOnce();
  });

  it('toggles dark mode through the theme service', () => {
    const component = TestBed.createComponent(MobilePortalLayoutComponent).componentInstance;

    component.setDarkMode(true);

    expect(setDarkMode).toHaveBeenCalledWith(true);
  });

  it('navigates to the profile page from the popover', () => {
    const component = TestBed.createComponent(MobilePortalLayoutComponent).componentInstance;
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    component.goToProfile();

    expect(navigate).toHaveBeenCalledWith(['/profile']);
  });
});
