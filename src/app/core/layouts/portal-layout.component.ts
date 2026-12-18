import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastModule } from 'primeng/toast';
import { SidebarComponent } from '@core/layouts/sidebar/sidebar.component';
import { HeaderComponent } from '@core/layouts/header/header.component';
import { MobilePortalLayoutComponent } from '@core/layouts/mobile/portal-mobile-layout.component';
import { PlatformService } from '@core/platform/platform.service';

@Component({
  selector: 'app-portal-layout',
  standalone: true,
  imports: [
    RouterOutlet,
    ToastModule,
    SidebarComponent,
    HeaderComponent,
    MobilePortalLayoutComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.portal-layout-mobile]': 'platform.useMobileShell()',
  },
  styleUrls: ['./portal-layout.component.css'],
  templateUrl: './portal-layout.component.html',
})
export class PortalLayoutComponent {
  protected readonly platform = inject(PlatformService);
}
