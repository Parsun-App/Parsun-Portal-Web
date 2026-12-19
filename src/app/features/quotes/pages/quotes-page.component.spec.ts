import { describe, it, expect, beforeEach, vi } from 'vite-plus/test';
import { TestBed, ComponentFixture } from '@angular/core/testing';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { signal } from '@angular/core';
import { Subject, of } from 'rxjs';
import { QuotesPageComponent } from '@features/quotes/pages/quotes-page.component';
import {
  QuotesService,
  QUOTES_DEFAULT_FILTER_STATUSES,
} from '@features/quotes/services/application/quotes.service';
import { ProductsApiService } from '@features/products/services/api/products-api.service';
import { PortalQuoteList } from '@features/quotes/models';
import { PortalProduct } from '@features/products/models';
import { QUOTES_MESSAGES } from '@features/quotes/messages/quotes.messages';
import { PdfViewerService } from '@core/pdf-viewer';

const QUOTES: PortalQuoteList[] = [
  {
    id: 'q1',
    quoteNumber: 'COT-0001',
    customerId: 'cust-1',
    customerName: 'Acme Corp',
    customerRif: 'J-123',
    status: 'DRAFT',
    expiryDate: '2026-09-01',
    subtotal: 500,
    createdAt: '2026-08-01',
    updatedAt: '2026-08-01',
  },
];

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
    categoryName: 'Muebles',
    active: true,
    photo: null,
    price: 120,
    availableStock: 8,
  },
];

describe('QuotesPageComponent', () => {
  let fixture: ComponentFixture<QuotesPageComponent>;
  let component: QuotesPageComponent;
  let serviceMock: {
    loading: ReturnType<typeof signal<boolean>>;
    quotes: ReturnType<typeof signal<PortalQuoteList[]>>;
    detail: ReturnType<typeof signal<unknown>>;
    detailDialogVisible: ReturnType<typeof signal<boolean>>;
    createDialogVisible: ReturnType<typeof signal<boolean>>;
    creating: ReturnType<typeof signal<boolean>>;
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
    cancelQuote: ReturnType<typeof vi.fn>;
    openCreateDialog: ReturnType<typeof vi.fn>;
    closeCreateDialog: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    notify: ReturnType<typeof vi.fn>;
    createDialogRequested$: Subject<void>;
  };
  let productsApiMock: { list: ReturnType<typeof vi.fn> };
  let router: Router;

  beforeEach(async () => {
    serviceMock = {
      loading: signal(false),
      quotes: signal<PortalQuoteList[]>(QUOTES),
      detail: signal(null),
      detailDialogVisible: signal(false),
      createDialogVisible: signal(false),
      creating: signal(false),
      searchTerm: signal(''),
      dateFrom: signal(''),
      dateTo: signal(''),
      filterStatus: signal<string[]>([...QUOTES_DEFAULT_FILTER_STATUSES]),
      totalElements: signal(QUOTES.length),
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
      cancelQuote: vi.fn(),
      openCreateDialog: vi.fn(),
      closeCreateDialog: vi.fn(),
      create: vi.fn(),
      notify: vi.fn(),
      createDialogRequested$: new Subject<void>(),
    };
    productsApiMock = {
      list: vi.fn().mockReturnValue(
        of({
          content: PRODUCTS,
          totalElements: 1,
          totalPages: 1,
          size: 100,
          number: 0,
          first: true,
          last: true,
          empty: false,
        }),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [QuotesPageComponent],
      providers: [
        provideHttpClient(withXhr()),
        provideRouter([]),
        { provide: QuotesService, useValue: serviceMock },
        { provide: ProductsApiService, useValue: productsApiMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(QuotesPageComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  it('should forward the quotes signal from the service', () => {
    expect(component.quotes).toBe(serviceMock.quotes);
  });

  it('should count panel filters without counting the search term', () => {
    expect(component.activeFilterCount()).toBe(0);
    serviceMock.searchTerm.set('acme');
    expect(component.activeFilterCount()).toBe(0);
    serviceMock.filterStatus.set(['SENT']);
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
    component.onStatusFilterChange(['SENT']);
    expect(serviceMock.onStatusFilterChange).toHaveBeenCalledWith(['SENT']);
  });

  it('should delegate opening a detail to the service', () => {
    component.openDetail('q1');
    expect(serviceMock.openDetail).toHaveBeenCalledWith('q1');
  });

  it('should consume focus once and preserve the collection when opening a detail', async () => {
    await router.navigateByUrl('/?focus=q1');

    expect(serviceMock.openDetail).toHaveBeenCalledWith('q1');
  });

  it('should not reopen while cleanup runs and should reopen for a later focus link', async () => {
    await router.navigateByUrl('/?focus=q1');
    await fixture.whenStable();

    expect(serviceMock.openDetail).toHaveBeenCalledTimes(1);

    await router.navigateByUrl('/?focus=q1');
    await fixture.whenStable();

    expect(serviceMock.openDetail).toHaveBeenCalledTimes(2);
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

  it('should use the filtered empty state when filters are active', () => {
    serviceMock.searchTerm.set('acme');
    expect(component.emptyConfig().title).toBe('Sin resultados');
  });

  it('should use the plain empty state when there are no filters', () => {
    expect(component.emptyConfig().title).toBe('No hay presupuestos');
  });

  it('should map converted quotes to the success severity', () => {
    expect(component.statusSeverity('CONVERTED')).toBe('success');
  });

  it('should map draft quotes to the secondary severity like the app', () => {
    expect(component.statusSeverity('DRAFT')).toBe('secondary');
  });

  it('should map expired quotes to the warn severity', () => {
    expect(component.statusSeverity('EXPIRED')).toBe('warn');
  });

  it('should map customer draft quotes to the warn severity', () => {
    expect(component.statusSeverity('CUSTOMER_DRAFT')).toBe('warn');
  });

  it('should render the page title', () => {
    const h1 = fixture.nativeElement.querySelector('h1');
    expect(h1.textContent.trim()).toBe('Presupuestos');
  });

  it('should render the filtered empty state title in the template', () => {
    serviceMock.quotes.set([]);
    serviceMock.searchTerm.set('acme');
    fixture.detectChanges();
    const title = fixture.nativeElement.querySelector('h3');
    expect(title.textContent.trim()).toBe('Sin resultados');
  });

  it('opens the product selector first when creating a quote', () => {
    component.openCreateDialog();
    expect(component.productSelectorVisible()).toBe(true);
    expect(component.lines().length).toBe(0);
    expect(serviceMock.openCreateDialog).not.toHaveBeenCalled();
  });

  it('resets the draft when opening the create dialog', () => {
    component.lines.set([
      { product: PRODUCTS[0], quantity: 1, unitPrice: 500 },
      { product: PRODUCTS[1], quantity: 1, unitPrice: 120 },
    ]);
    component.notes.set('urgente');
    component.openCreateDialog();
    expect(component.lines().length).toBe(0);
    expect(component.notes()).toBe('');
  });

  it('opens the form with the selected product after confirming the selector', () => {
    component.openCreateDialog();
    component.onProductSelected([{ product: PRODUCTS[0], quantity: 2 }]);

    expect(component.lines().length).toBe(1);
    expect(component.lines()[0].product?.id).toBe('p1');
    expect(component.lines()[0].quantity).toBe(2);
    expect(component.lines()[0].unitPrice).toBe(500);
    expect(serviceMock.openCreateDialog).toHaveBeenCalledOnce();
  });

  it('adds several products at once from the selector', () => {
    component.openCreateDialog();
    component.onProductSelected([
      { product: PRODUCTS[0], quantity: 1 },
      { product: PRODUCTS[1], quantity: 2 },
    ]);

    expect(component.lines()).toHaveLength(2);
    expect(component.lines().map((line) => line.product?.id)).toEqual(['p1', 'p2']);
    expect(component.lines()[1].quantity).toBe(2);
  });

  it('opens the selector when adding another line inside the form', () => {
    component.openCreateDialog();
    component.onProductSelected([{ product: PRODUCTS[0], quantity: 1 }]);
    component.openCreateDialog();
    component.onProductSelected([{ product: PRODUCTS[1], quantity: 1 }]);
    component.addLine();
    expect(component.productSelectorVisible()).toBe(true);
    expect(component.selectorTargetLineIndex()).toBeNull();
  });

  it('replaces the product of an existing line through the selector', () => {
    component.lines.set([{ product: PRODUCTS[0], quantity: 1, unitPrice: 500 }]);
    component.openProductSelectorForLine(0);
    expect(component.selectorTargetLineIndex()).toBe(0);
    component.onProductSelected([{ product: PRODUCTS[1], quantity: 3 }]);

    expect(component.lines()[0].product?.id).toBe('p2');
    expect(component.lines()[0].quantity).toBe(3);
    expect(component.lines()[0].unitPrice).toBe(120);
  });

  it('does not allow the same product in more than one line', () => {
    component.lines.set([{ product: PRODUCTS[0], quantity: 1, unitPrice: 500 }]);
    component.selectorTargetLineIndex.set(null);
    component.onProductSelected([{ product: PRODUCTS[0], quantity: 1 }]);

    expect(component.lines().length).toBe(1);
    expect(serviceMock.notify).toHaveBeenCalledWith(QUOTES_MESSAGES.duplicateProductError);
  });

  it('excludes products already used in other lines from the selector', () => {
    component.lines.set([
      { product: PRODUCTS[0], quantity: 1, unitPrice: 500 },
      { product: null, quantity: 1, unitPrice: 0 },
    ]);
    component.openProductSelectorForLine(1);
    expect(component.selectorExcludedProductIds()).toEqual(['p1']);
    component.openProductSelectorForLine(0);
    expect(component.selectorExcludedProductIds()).toEqual([]);
  });

  it('computes the draft total from the lines', () => {
    component.lines.set([
      { product: PRODUCTS[0], quantity: 2, unitPrice: 500 },
      { product: PRODUCTS[1], quantity: 1, unitPrice: 120 },
    ]);
    expect(component.draftTotal()).toBe(1120);
  });

  it('disables submit until at least one line is complete', () => {
    expect(component.canSubmit()).toBe(false);
    component.lines.set([{ product: PRODUCTS[0], quantity: 1, unitPrice: 500 }]);
    expect(component.canSubmit()).toBe(true);
  });

  it('submits the request to the service', () => {
    component.lines.set([{ product: PRODUCTS[0], quantity: 3, unitPrice: 500 }]);
    component.notes.set('  urgente  ');
    component.submit();
    expect(serviceMock.create).toHaveBeenCalledWith({
      lines: [{ productId: 'p1', quantity: 3, unitPrice: 500 }],
      notes: 'urgente',
    });
  });

  it('rejects submit while a quantity exceeds the available stock', () => {
    component.lines.set([{ product: PRODUCTS[0], quantity: 1, unitPrice: 500 }]);
    component.updateLineQuantity(0, 33333);
    expect(component.lines()[0].quantity).toBe(33333);
    expect(component.canSubmit()).toBe(false);
  });

  it('blocks submit when a line exceeds the available stock', () => {
    component.lines.set([{ product: PRODUCTS[1], quantity: 13, unitPrice: 120 }]);
    expect(component.canSubmit()).toBe(false);
    component.submit();
    expect(serviceMock.notify).toHaveBeenCalledWith(QUOTES_MESSAGES.validationError);
    expect(serviceMock.create).not.toHaveBeenCalled();
  });

  it('blocks submit when a line has a non-positive quantity', () => {
    component.lines.set([{ product: PRODUCTS[0], quantity: 0, unitPrice: 500 }]);
    expect(component.canSubmit()).toBe(false);
  });

  it('notifies a validation warning when submitting an incomplete draft', () => {
    component.submit();
    expect(serviceMock.notify).toHaveBeenCalledWith(QUOTES_MESSAGES.validationError);
    expect(serviceMock.create).not.toHaveBeenCalled();
  });

  it('should expose the report action right below detail and cancel last', () => {
    const actions = component.actionsFor(QUOTES[0]);
    expect(actions.map((item) => item.label)).toEqual([
      'Ver detalle',
      'Ver reporte de presupuesto',
      'Editar',
      'Cancelar',
    ]);
    expect(actions[1].icon).toBe('pi pi-file-pdf');
  });

  it('should open the quote cancellation dialog and delegate the reason', () => {
    component.cancelQuote('q1');
    expect(component.cancelDialogVisible()).toBe(true);
    component.confirmCancelQuote('Expiró la oferta');
    expect(serviceMock.cancelQuote).toHaveBeenCalledWith('q1', 'Expiró la oferta');
    expect(component.cancelDialogVisible()).toBe(false);
  });

  it('should open the quote PDF report in the PDF viewer', () => {
    const open = vi.spyOn(TestBed.inject(PdfViewerService), 'open').mockImplementation(() => {});
    component.openQuotePdf('q1');

    expect(open).toHaveBeenCalledWith({
      url: '/api/portal/quotes/q1/pdf',
      title: 'Reporte de Presupuesto',
      fileName: 'presupuesto-COT-0001.pdf',
    });
  });
});
