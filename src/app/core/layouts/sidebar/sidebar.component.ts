import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { DrawerModule } from 'primeng/drawer';
import { TooltipModule } from 'primeng/tooltip';
import { PortalSidebarService } from '@core/layouts/portal-sidebar.service';
import { PORTAL_MENU_ITEMS, PortalMenuItem } from '@core/layouts/portal-navigation';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, DrawerModule, TooltipModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./sidebar.component.css'],
  templateUrl: './sidebar.component.html',
})
export class SidebarComponent {
  readonly sidebar = inject(PortalSidebarService);

  readonly menuItems: PortalMenuItem[] = PORTAL_MENU_ITEMS;
}
