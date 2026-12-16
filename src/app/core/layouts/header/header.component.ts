import { Component, inject, computed, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '@features/auth/services/application/auth.service';
import { Popover, PopoverModule } from 'primeng/popover';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { NotificationBellComponent } from '@core/notifications/components/notification-bell/notification-bell.component';
import { PortalSidebarService } from '@core/layouts/portal-sidebar.service';
import { ThemeService } from '@core/theme/theme.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [FormsModule, PopoverModule, ToggleSwitchModule, NotificationBellComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './header.component.html',
})
export class HeaderComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly theme = inject(ThemeService);
  readonly sidebar = inject(PortalSidebarService);
  readonly currentUser = this.authService.currentUser;

  @ViewChild('userMenu') userMenu!: Popover;

  readonly isDarkMode = this.theme.isDarkMode;
  readonly initials = computed(() => {
    const name = this.currentUser()?.legalName?.trim();
    if (!name) return 'P';
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('');
  });

  setDarkMode(enabled: boolean): void {
    this.theme.setDarkMode(enabled);
  }

  logout(): void {
    this.userMenu?.hide();
    this.authService.logout();
  }

  toggleUserMenu(event: Event): void {
    this.userMenu.toggle(event);
  }

  goToProfile(): void {
    this.userMenu?.hide();
    void this.router.navigate(['/profile']);
  }
}
