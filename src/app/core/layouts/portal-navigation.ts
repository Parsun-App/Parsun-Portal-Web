import { PORTAL_MODULE_COLORS } from '@shared/utils/module-colors';

export interface PortalMenuItem {
  label: string;
  icon: string;
  route: string;
  color: string;
}

export const PORTAL_MENU_ITEMS: PortalMenuItem[] = [
  {
    label: 'Dashboard',
    icon: 'pi pi-chart-line',
    route: '/dashboard',
    color: PORTAL_MODULE_COLORS.dashboard.icon,
  },
  {
    label: 'Productos',
    icon: 'pi pi-box',
    route: '/products',
    color: PORTAL_MODULE_COLORS.products.icon,
  },
  {
    label: 'Presupuestos',
    icon: 'pi pi-file-edit',
    route: '/quotes',
    color: PORTAL_MODULE_COLORS.quotes.icon,
  },
  {
    label: 'Pedidos',
    icon: 'pi pi-shopping-cart',
    route: '/orders',
    color: PORTAL_MODULE_COLORS.orders.icon,
  },
  {
    label: 'Facturas',
    icon: 'pi pi-file',
    route: '/invoices',
    color: PORTAL_MODULE_COLORS.invoices.icon,
  },
  {
    label: 'Historial de pagos',
    icon: 'pi pi-credit-card',
    route: '/payments',
    color: PORTAL_MODULE_COLORS.payments.icon,
  },
];

export const PORTAL_BOTTOM_NAV_ITEMS: PortalMenuItem[] = [
  PORTAL_MENU_ITEMS[0],
  PORTAL_MENU_ITEMS[1],
  PORTAL_MENU_ITEMS[2],
  PORTAL_MENU_ITEMS[3],
  PORTAL_MENU_ITEMS[4],
  { ...PORTAL_MENU_ITEMS[5], label: 'Pagos' },
];
