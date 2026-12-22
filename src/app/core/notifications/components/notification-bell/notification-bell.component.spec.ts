import { TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';
import { NotificationBellComponent } from '@core/notifications/components/notification-bell/notification-bell.component';
import {
  AppNotification,
  NotificationApiService,
} from '@core/notifications/services/api/notification-api.service';
import { NotificationWebSocketService } from '@core/notifications/services/websocket/notification-websocket.service';
import { NotificationDestinationResolver } from '@core/notifications/services/navigation/notification-destination.resolver';

const notification: AppNotification = {
  id: 'n1',
  type: 'PAYMENT_APPROVED',
  title: 'Pago',
  message: 'Aprobado',
  referenceType: 'PAYMENT',
  referenceId: 'p1',
  isRead: false,
  createdAt: '2026-08-11T12:00:00',
  readAt: null,
};

describe('NotificationBellComponent', () => {
  let component: NotificationBellComponent;
  let api: {
    markAsRead: ReturnType<typeof vi.fn>;
    getUnreadCount: ReturnType<typeof vi.fn>;
    list: ReturnType<typeof vi.fn>;
    markAllAsRead: ReturnType<typeof vi.fn>;
  };
  let resolver: { navigate: ReturnType<typeof vi.fn> };
  let panelHideMock: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    api = {
      markAsRead: vi.fn(() => of(void 0)),
      getUnreadCount: vi.fn(() => of({ count: 0 })),
      list: vi.fn(() => of([])),
      markAllAsRead: vi.fn(() => of(void 0)),
    };
    resolver = { navigate: vi.fn(() => Promise.resolve()) };
    await TestBed.configureTestingModule({
      imports: [NotificationBellComponent],
      providers: [
        { provide: NotificationApiService, useValue: api },
        {
          provide: NotificationWebSocketService,
          useValue: { connect: vi.fn(), notification$: new Subject<AppNotification>() },
        },
        { provide: NotificationDestinationResolver, useValue: resolver },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(NotificationBellComponent);
    component = fixture.componentInstance;
    panelHideMock = vi.fn();
    component.panel = { hide: panelHideMock } as never;
  });

  it('should sync the unread badge with the loaded unread notifications', () => {
    component.unreadCount.set(1);
    api.list.mockReturnValue(of([]));

    component.loadNotifications();

    expect(component.notifications()).toEqual([]);
    expect(component.unreadCount()).toBe(0);
  });

  it('should mark a notification as read without navigating', () => {
    component.unreadCount.set(1);
    component.notifications.set([notification]);

    component.markNotificationAsRead(notification);

    expect(api.markAsRead).toHaveBeenCalledWith('n1');
    expect(component.unreadCount()).toBe(0);
    expect(component.notifications()).toEqual([]);
    expect(resolver.navigate).not.toHaveBeenCalled();
  });

  it('should mark the notification as read when opening its destination', () => {
    component.unreadCount.set(1);
    component.notifications.set([notification]);

    component.openNotification(notification);

    expect(api.markAsRead).toHaveBeenCalledWith('n1');
    expect(component.unreadCount()).toBe(0);
    expect(component.notifications()).toEqual([]);
    expect(panelHideMock).toHaveBeenCalled();
    expect(resolver.navigate).toHaveBeenCalledWith('PAYMENT', 'p1');
  });

  it('should not mark an already read notification again when opening it', () => {
    component.notifications.set([{ ...notification, isRead: true }]);

    component.openNotification({ ...notification, isRead: true });

    expect(api.markAsRead).not.toHaveBeenCalled();
    expect(resolver.navigate).toHaveBeenCalledWith('PAYMENT', 'p1');
  });

  it('should not handle clicks on the notification card body', () => {
    component.onNotificationCardClick();

    expect(api.markAsRead).not.toHaveBeenCalled();
    expect(resolver.navigate).not.toHaveBeenCalled();
    expect(panelHideMock).not.toHaveBeenCalled();
  });

  it('should handle clicks on the explicit notification action', () => {
    component.openNotification(notification);

    expect(api.markAsRead).toHaveBeenCalledWith('n1');
    expect(resolver.navigate).toHaveBeenCalledWith('PAYMENT', 'p1');
  });
});
