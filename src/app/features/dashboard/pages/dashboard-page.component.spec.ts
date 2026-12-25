import { describe, it, expect, beforeEach, vi } from 'vite-plus/test';
import { TestBed, ComponentFixture } from '@angular/core/testing';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { Subject } from 'rxjs';
import { DashboardPageComponent } from '@features/dashboard/pages/dashboard-page.component';
import { DashboardService } from '@features/dashboard/services/application/dashboard.service';
import { AuthService } from '@features/auth/services/application/auth.service';
import { QuotesService } from '@features/quotes/services/application/quotes.service';
import { OrdersService } from '@features/orders/services/application/orders.service';
import { ProductsApiService } from '@features/products/services/api/products-api.service';
import { ProductsService } from '@features/products/services/application/products.service';
import { PortalDashboard } from '@features/dashboard/models';

function createMockService() {
  return {
    loading: signal(false),
    creating: signal(false),
    quotes: signal([]),
    orders: signal([]),
    totalElements: signal(0),
    currentPage: signal(0),
    pageSize: signal(10),
    summaryPending: signal(0),
    summaryTotalAmount: signal(0),
    detail: signal(null),
    detailDialogVisible: signal(false),
    createDialogVisible: signal(false),
    searchTerm: signal(''),
    filterStatus: signal<string[]>([]),
    dateFrom: signal(''),
    dateTo: signal(''),
    openCreateDialog: vi.fn(),
    openDetail: vi.fn(),
    onSearch: vi.fn(),
    onStatusFilterChange: vi.fn(),
    onDateFilterChange: vi.fn(),
    clearFilters: vi.fn(),
    load: vi.fn(),
    onPageChange: vi.fn(),
    cancelQuote: vi.fn(),
    cancelOrder: vi.fn(),
    createDialogRequested$: new Subject<void>(),
    created$: new Subject<void>(),
    requestCreateDialog: vi.fn(),
  };
}

const PORTAL_DASHBOARD: PortalDashboard = {
  draftQuotes: 2,
  confirmedOrders: 1,
  pendingInvoices: 1,
  pendingAmount: 400,
  availableBalance: 125,
  recentActivity: [],
  pendingOrders: 2,
};

describe('DashboardPageComponent', () => {
  let fixture: ComponentFixture<DashboardPageComponent>;
  let component: DashboardPageComponent;

  beforeEach(async () => {
    const dashboardMock = {
      loading: signal(false),
      dashboard: signal<PortalDashboard | null>(PORTAL_DASHBOARD),
      load: vi.fn(),
    };
    const authMock = {
      currentUser: vi.fn().mockReturnValue({ legalName: 'Inversiones Global S.A.' }),
    };

    await TestBed.configureTestingModule({
      imports: [DashboardPageComponent],
      providers: [
        provideHttpClient(withXhr()),
        provideRouter([]),
        { provide: DashboardService, useValue: dashboardMock },
        { provide: AuthService, useValue: authMock },
        { provide: QuotesService, useValue: createMockService() },
        { provide: OrdersService, useValue: createMockService() },
        { provide: ProductsApiService, useValue: { downloadCatalogPdf: vi.fn() } },
        {
          provide: ProductsService,
          useValue: {
            categoryOptions: signal([{ label: 'Todos los departamentos', value: null }]),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should render the pending amount card with full amount when below one thousand', () => {
    const card = component.buildStats(PORTAL_DASHBOARD).find((c) => c.label === 'Monto Pendiente');
    expect(card?.value).toBe(400);
    expect(card?.isCurrency).toBe(true);
  });

  it('should render the pending amount card with full amount when at least one thousand', () => {
    const card = component
      .buildStats({ ...PORTAL_DASHBOARD, pendingAmount: 1200 })
      .find((c) => c.label === 'Monto Pendiente');
    expect(card?.value).toBe(1200);
    expect(card?.isCurrency).toBe(true);
  });

  it('should display the pending amount as $400.00 in the template', () => {
    const cards: NodeListOf<HTMLAnchorElement> = fixture.nativeElement.querySelectorAll('a');
    const pendingCard = Array.from(cards).find((card) =>
      card.textContent?.includes('Monto Pendiente'),
    );
    expect(pendingCard?.textContent).toContain('$400.00');
  });

  it('should render recent activity references and numbers in the mobile layout', () => {
    component.dashboard.set({
      ...PORTAL_DASHBOARD,
      recentActivity: [
        {
          type: 'INVOICE',
          number: 'F-000123',
          reference: 'REF-AB-77',
          date: '2026-12-10',
          status: 'PENDING_PAYMENT',
          amount: 380.5,
        },
        {
          type: 'PAYMENT',
          number: 'C-000099',
          date: '2026-12-08',
          status: 'APPROVED',
          amount: 96.39,
        },
      ],
    });
    fixture.detectChanges();

    const text: string = fixture.nativeElement.textContent;
    expect(text).toContain('REF-AB-77');
    expect(text).toContain('F-000123');
    expect(text).toContain('C-000099');
  });

  it('should include the available balance as a currency stat card', () => {
    const card = component.buildStats(PORTAL_DASHBOARD).find((c) => c.label === 'Saldo a Favor');
    expect(card?.value).toBe(125);
    expect(card?.isCurrency).toBe(true);
    expect(card?.route).toBe('/invoices');
  });

  it('should display the full pending amount in the template', () => {
    component.dashboard.set({ ...PORTAL_DASHBOARD, pendingAmount: 1200 });
    fixture.detectChanges();

    const cards: NodeListOf<HTMLAnchorElement> = fixture.nativeElement.querySelectorAll('a');
    const pendingCard = Array.from(cards).find((card) =>
      card.textContent?.includes('Monto Pendiente'),
    );
    expect(pendingCard?.textContent).toContain('$1,200.00');
  });
});
