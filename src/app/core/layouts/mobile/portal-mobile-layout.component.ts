import {
  ChangeDetectorRef,
  Component,
  ViewChild,
  computed,
  inject,
  ChangeDetectionStrategy,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { IonContent, IonFooter, IonHeader, IonToolbar } from '@ionic/angular';
import { ToastModule } from 'primeng/toast';
import { Popover, PopoverModule } from 'primeng/popover';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { AuthService } from '@features/auth/services/application/auth.service';
import { NotificationBellComponent } from '@core/notifications/components/notification-bell/notification-bell.component';
import { PORTAL_BOTTOM_NAV_ITEMS } from '@core/layouts/portal-navigation';
import { ThemeService } from '@core/theme/theme.service';

@Component({
  selector: 'app-mobile-portal-layout',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    IonContent,
    IonFooter,
    IonHeader,
    IonToolbar,
    PopoverModule,
    ToastModule,
    ToggleSwitchModule,
    NotificationBellComponent,
  ],
  templateUrl: './portal-mobile-layout.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./portal-mobile-layout.component.css'],
})
export class MobilePortalLayoutComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  readonly theme = inject(ThemeService);
  readonly currentUser = this.authService.currentUser;

  @ViewChild('userMenu') userMenu!: Popover;

  readonly bottomNavItems = PORTAL_BOTTOM_NAV_ITEMS;
  readonly initials = computed(() => {
    const name = this.currentUser()?.legalName?.trim();
    if (!name) return 'P';
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('');
  });

  toggleUserMenu(event: Event): void {
    this.userMenu.toggle(event);
    this.cdr.detectChanges();
  }

  onContentScroll(): void {
    if (this.hasVisibleDialog()) return;
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  }

  private hasVisibleDialog(): boolean {
    return Array.from(document.querySelectorAll('.p-dialog')).some((element) => {
      const rect = element.getBoundingClientRect();
      const style = window.getComputedStyle(element);
      return (
        rect.width > 0 &&
        rect.height > 0 &&
        style.display !== 'none' &&
        style.visibility !== 'hidden'
      );
    });
  }

  setDarkMode(enabled: boolean): void {
    this.theme.setDarkMode(enabled);
  }

  goToProfile(): void {
    this.userMenu?.hide();
    void this.router.navigate(['/profile']);
  }

  logout(): void {
    this.userMenu?.hide();
    this.authService.logout();
  }
}
