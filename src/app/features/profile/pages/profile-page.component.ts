import { Component, inject, ChangeDetectionStrategy, computed, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { ProfileService } from '@features/profile/services/application/profile.service';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '@shared/components/ui';
import { PORTAL_MODULE_COLORS } from '@shared/utils/module-colors';
import { ChangePasswordDialogComponent } from '@features/profile/components/change-password-dialog/change-password-dialog.component';

@Component({
  selector: 'app-profile-page',
  standalone: true,
  imports: [
    CurrencyPipe,
    TagModule,
    ButtonModule,
    ChangePasswordDialogComponent,
    EmptyStateComponent,
    PageHeaderComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './profile-page.component.html',
})
export class ProfilePageComponent {
  readonly colors = PORTAL_MODULE_COLORS;
  private readonly profileService = inject(ProfileService);

  readonly loading = this.profileService.loading;
  readonly profile = this.profileService.profile;
  readonly showChangePasswordDialog = signal(false);
  readonly initials = computed(() => {
    const name = this.profile()?.legalName?.trim();
    if (!name) return 'P';
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('');
  });

  constructor() {
    this.profileService.load();
  }

  openChangePasswordDialog(): void {
    this.showChangePasswordDialog.set(true);
  }
}
