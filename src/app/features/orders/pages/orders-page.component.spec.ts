import { describe, it, expect, beforeEach, vi } from 'vite-plus/test';
import { TestBed, ComponentFixture } from '@angular/core/testing';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { signal } from '@angular/core';
import { Subject, of } from 'rxjs';
import type { Observable } from 'rxjs';
import { ConfirmationService } from 'primeng/api';
import type { Confirmation } from 'primeng/api';
import { OrdersPageComponent } from '@features/orders/pages/orders-page.component';
import {
  OrdersService,
  ORDERS_DEFAULT_FILTER_STATUSES,
} from '@features/orders/services/application/orders.service';
import { PortalOrderList } from '@features/orders/models';
import { PortalProduct } from '@features/products/models';
import { PdfViewerService } from '@core/pdf-viewer';

const PRODUCTS: PortalProduct[] = [
  {
    id: 'p1',
    code: 'PROD-001',
    name: 'Mesa Roble',
    description: 'Mesa de roble',
    categoryId: 'c1',
    categoryName: 'Muebles',
    active: true,
    photo: null,
    price: 500,
    availableStock: 12,
  },
  {
    id: 'p2',
    code: 'PROD-002',
    name: 'Silla Oficina',
    description: 'Silla ergonómica',
    categoryId: 'c2',
    categoryName: 'Oficina',
    active: true,
    photo: null,
    price: 120,
    availableStock: 8,
  },
];

const ORDERS: PortalOrderList[] = [
  {
    id: 'o1',
    orderNumber: 'ORD-0001',
    customerId: 'cust-1',
    customerName: 'Acme Corp',
    status: 'DRAFT',
    subtotal: 500,
    lineCount: 1,
    invoiceId: null,
    createdAt: '2026-08-01',
  },
];

describe('OrdersPageComponent', () => {
  let fixture: ComponentFixture<OrdersPageComponent>;
  let component: OrdersPageComponent;
  let serviceMock: {
    loading: ReturnType<typeof signal<boolean>>;
    creating: ReturnType<typeof signal<boolean>>;
    orders: ReturnType<typeof signal<PortalOrderList[]>>;
    detail: ReturnType<typeof signal<unknown>>;
    detailDialogVisible: ReturnType<typeof signal<boolean>>;
    createDialogVisible: ReturnType<typeof signal<boolean>>;
    searchTerm: ReturnType<typeof signal<string>>;
    dateFrom: ReturnType<typeof signal<string>>;
    dateTo: ReturnType<typeof signal<string>>;
    filterStatus: ReturnType<typeof signal<string[]>>;
    totalElements: ReturnType<typeof signal<number>>;
    currentPage: ReturnType<typeof signal<number>>;
    pageSize: ReturnType<typeof signal<number>>;
    summaryPending: ReturnType<typeof signal<number>>;
    summaryTotalAmount: ReturnType<typeof signal<number>>;
    load: ReturnType<typeof vi.fn>;
    onSearch: ReturnType<typeof vi.fn>;
    onDateFilterChange: ReturnType<typeof vi.fn>;
    onStatusFilterChange: ReturnType<typeof vi.fn>;
    onPageChange: ReturnType<typeof vi.fn>;
    clearFilters: ReturnType<typeof vi.fn>;
    openDetail: ReturnType<typeof vi.fn>;
    confirmOrder: ReturnType<typeof vi.fn>;
    cancelOrder: ReturnType<typeof vi.fn>;
    createDialogRequested$: Subject<void>;
    notify: ReturnType<typeof vi.fn>;
    openCreateDialog: ReturnType<typeof vi.fn>;
  };
  let confirmationMock: {
    confirm: ReturnType<typeof vi.fn>;
    requireConfirmation$: Observable<Confirmation | null>;
  };
  let router: Router;

  beforeEach(async () => {
    serviceMock = {
      loading: signal(false),
      creating: signal(false),
      orders: signal<PortalOrderList[]>(ORDERS),
      detail: signal(null),
      detailDialogVisible: signal(false),
      createDialogVisible: signal(false),
      searchTerm: signal(''),
      dateFrom: signal(''),
      dateTo: signal(''),
      filterStatus: signal<string[]>([...ORDERS_DEFAULT_FILTER_STATUSES]),
      totalElements: signal(ORDERS.length),
      currentPage: signal(0),
      pageSize: signal(10),
      summaryPending: signal(1),
      summaryTotalAmount: signal(500),
      load: vi.fn(),
      onSearch: vi.fn(),
      onDateFilterChange: vi.fn(),
      onStatusFilterChange: vi.fn(),
      onPageChange: vi.fn(),
      clearFilters: vi.fn(),
      openDetail: vi.fn(),
      confirmOrder: vi.fn(),
      cancelOrder: vi.fn(),
      createDialogRequested$: new Subject<void>(),
      notify: vi.fn(),
      openCreateDialog: vi.fn(),
    };
    confirmationMock = { confirm: vi.fn(), requireConfirmation$: of(null) };

    await TestBed.configureTestingModule({
      imports: [OrdersPageComponent],
      providers: [
        provideHttpClient(withXhr()),
        provideRouter([]),
        { provide: OrdersService, useValue: serviceMock },
      ],
    })
      .overrideComponent(OrdersPageComponent, {
        set: { providers: [{ provide: ConfirmationService, useValue: confirmationMock }] },
      })
      .compileComponents();

    fixture = TestBed.createComponent(OrdersPageComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  it('should forward the orders signal from the service', () => {
    expect(component.orders).toBe(serviceMock.orders);
  });

  it('should count panel filters without counting the search term', () => {
    expect(component.activeFilterCount()).toBe(0);
    serviceMock.searchTerm.set('acme');
    expect(component.activeFilterCount()).toBe(0);
    serviceMock.filterStatus.set(['DRAFT']);
    expect(component.activeFilterCount()).toBe(1);
  });

  it('should delegate clear filters to the service', () => {
    component.clearFilters();
    expect(serviceMock.clearFilters).toHaveBeenCalledTimes(1);
  });

  it('should delegate search changes to the service', () => {
    component.onSearch('acme');
    expect(serviceMock.onSearch).toHaveBeenCalledWith('acme');
  });

  it('should delegate status filter changes to the service', () => {
    component.onStatusFilterChange(['DRAFT']);
    expect(serviceMock.onStatusFilterChange).toHaveBeenCalledWith(['DRAFT']);
  });

  it('should delegate opening a detail to the service', () => {
    component.openDetail('o1');
    expect(serviceMock.openDetail).toHaveBeenCalledWith('o1');
  });

  it('should consume focus once and preserve the collection when opening a detail', async () => {
    await router.navigateByUrl('/?focus=o1');

    expect(serviceMock.openDetail).toHaveBeenCalledWith('o1');
  });

  it('should clear focus with replaceUrl while preserving unrelated query parameters', async () => {
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(false);

    await expect(component.clearFocus()).resolves.toBeUndefined();

    expect(navigate).toHaveBeenCalledWith(
      [],
      expect.objectContaining({
        queryParams: { focus: null },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      }),
    );
  });

  it('should close the detail and safely absorb a rejected focus cleanup', async () => {
    vi.spyOn(router, 'navigate').mockRejectedValue(new Error('navigation failed'));
    component.detailDialogVisible.set(true);

    await expect(component.clearFocus()).resolves.toBeUndefined();
    component.closeDetail();

    expect(component.detailDialogVisible()).toBe(false);
  });

  it('should open the cancellation dialog and delegate the cancellation reason', () => {
    component.cancelOrder('o1');
    expect(component.cancelDialogVisible()).toBe(true);
    expect(component.cancelTargetId()).toBe('o1');

    component.confirmCancelOrder('Cliente desistió');
    expect(serviceMock.cancelOrder).toHaveBeenCalledWith('o1', 'Cliente desistió');
    expect(component.cancelDialogVisible()).toBe(false);
    expect(component.cancelTargetId()).toBeNull();
  });

  it('should map draft orders to the secondary severity like the app', () => {
    expect(component.statusSeverity('DRAFT')).toBe('secondary');
  });

  it('should match the app severity for confirmed and invoiced orders', () => {
    expect(component.statusSeverity('CONFIRMED')).toBe('info');
    expect(component.statusSeverity('INVOICED')).toBe('success');
  });

  it('should map customer draft orders to the warn severity', () => {
    expect(component.statusSeverity('CUSTOMER_DRAFT')).toBe('warn');
  });

  it('should map cancelled orders to the danger severity', () => {
    expect(component.statusSeverity('CANCELLED')).toBe('danger');
  });

  it('should use the plain empty state when there are no filters', () => {
    expect(component.emptyConfig().title).toBe('No hay pedidos');
  });

  it('opens the product selector first when creating an order', () => {
    component.openCreateDialog();
    expect(component.productSelectorVisible()).toBe(true);
    expect(component.lines().length).toBe(0);
    expect(serviceMock.openCreateDialog).not.toHaveBeenCalled();
  });

  it('adds several products at once from the selector and opens the form', () => {
    component.openCreateDialog();
    component.onProductSelected([
      { product: PRODUCTS[0], quantity: 2 },
      { product: PRODUCTS[1], quantity: 1 },
    ]);

    expect(component.lines()).toHaveLength(2);
    expect(component.lines()[0].quantity).toBe(2);
    expect(component.lines()[1].unitPrice).toBe(120);
    expect(serviceMock.openCreateDialog).toHaveBeenCalledOnce();
  });

  it('opens the selector when adding or changing a line product', () => {
    component.lines.set([{ product: PRODUCTS[0], quantity: 1, unitPrice: 500 }]);
    component.addLine();
    expect(component.productSelectorVisible()).toBe(true);
    expect(component.selectorTargetLineIndex()).toBeNull();
    component.openProductSelectorForLine(0);
    expect(component.selectorTargetLineIndex()).toBe(0);
  });

  it('blocks submit when a line exceeds the available stock', () => {
    component.lines.set([{ product: PRODUCTS[0], quantity: 13, unitPrice: 500 }]);
    expect(component.canSubmit()).toBe(false);
    component.submit();
    expect(serviceMock.notify).toHaveBeenCalled();
  });

  it('should render the page title', () => {
    const h1 = fixture.nativeElement.querySelector('h1');
    expect(h1.textContent.trim()).toBe('Pedidos');
  });

  it('should expose the report action right below detail and cancel last', () => {
    const actions = component.actionsFor(ORDERS[0]);
    expect(actions.map((item) => item.label)).toEqual([
      'Ver detalle',
      'Ver reporte de pedido',
      'Editar',
      'Cancelar',
    ]);
    expect(actions[1].icon).toBe('pi pi-file-pdf');
  });

  it('should open the order PDF report in the PDF viewer', () => {
    const open = vi.spyOn(TestBed.inject(PdfViewerService), 'open').mockImplementation(() => {});
    component.openOrderPdf('o1');

    expect(open).toHaveBeenCalledWith({
      url: '/api/portal/orders/o1/pdf',
      title: 'Reporte de Pedido',
      fileName: 'pedido-ORD-0001.pdf',
    });
  });
});
