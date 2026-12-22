import {
  Component,
  inject,
  computed,
  signal,
  ChangeDetectionStrategy,
  OnInit,
} from '@angular/core';
import { CurrencyPipe, DatePipe, Location } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableModule, TablePageEvent } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { TextareaModule } from 'primeng/textarea';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { PopoverModule } from 'primeng/popover';
import { AutoCompleteModule } from 'primeng/autocomplete';
import { PaginatorModule } from 'primeng/paginator';
import type { PaginatorState } from 'primeng/paginator';
import { Subject, finalize, takeUntil } from 'rxjs';
import { ActivatedRoute, Router } from '@angular/router';
import {
  QuotesService,
  QUOTES_DEFAULT_FILTER_STATUSES,
} from '@features/quotes/services/application/quotes.service';
import { LoadingOverlayService } from '@core/loading/loading-overlay.service';
import { PdfViewerDialogComponent, PdfViewerService } from '@core/pdf-viewer';
import { environment } from '@env/environment';
import { PortalQuoteList } from '@features/quotes/models';
import { ProductsApiService } from '@features/products/services/api/products-api.service';
import {
  OrdersApiService,
  PortalCreditStatus,
} from '@features/orders/services/api/orders-api.service';
import { ProductSelectorResult } from '@features/products/components/product-selector-dialog/product-selector-dialog.component';
import { PortalProduct } from '@features/products/models';
import { getStatusLabel } from '@shared/utils/status-labels';
import { PORTAL_MODULE_COLORS } from '@shared/utils/module-colors';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { MetricCardComponent, PageHeaderComponent } from '@shared/components/ui';
import {
  ListActionButtonsComponent,
  ListFiltersComponent,
  type ListAction,
} from '@shared/components/list';
import { QuoteDetailDialogComponent } from '@features/quotes/components/quote-detail-dialog/quote-detail-dialog.component';
import { QuoteFormDialogComponent } from '@features/quotes/components/quote-form-dialog/quote-form-dialog.component';
import { ProductSelectorDialogComponent } from '@features/products/components/product-selector-dialog/product-selector-dialog.component';
import { CancelReasonDialogComponent } from '@shared/components/cancel-reason-dialog/cancel-reason-dialog.component';

import { QUOTES_MESSAGES } from '@features/quotes/messages/quotes.messages';
import { clearNotificationFocusFromUrl } from '@shared/utils/notification-focus-url';

type StatusSeverity = 'info' | 'success' | 'danger' | 'warn' | 'secondary' | 'contrast';

interface FormLine {
  product: PortalProduct | null;
  quantity: number;
  unitPrice: number;
}

@Component({
  selector: 'app-quotes-page',
  standalone: true,
  imports: [
    CurrencyPipe,
    DatePipe,
    FormsModule,
    TableModule,
    TagModule,
    DialogModule,
    ButtonModule,
    TooltipModule,
    IconFieldModule,
    InputIconModule,
    InputTextModule,
    InputNumberModule,
    TextareaModule,
    SelectModule,
    DatePickerModule,
    PopoverModule,
    AutoCompleteModule,
    PaginatorModule,
    EmptyStateComponent,
    ListFiltersComponent,
    ListActionButtonsComponent,
    MetricCardComponent,
    PageHeaderComponent,
    QuoteDetailDialogComponent,
    QuoteFormDialogComponent,
    ProductSelectorDialogComponent,
    PdfViewerDialogComponent,
    CancelReasonDialogComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './quotes-page.component.html',
})
export class QuotesPageComponent implements OnInit {
  private readonly destroy$ = new Subject<void>();
  readonly colors = PORTAL_MODULE_COLORS;
  private readonly quotesService = inject(QuotesService);
  private readonly loadingOverlay = inject(LoadingOverlayService);
  private readonly pdfViewerService = inject(PdfViewerService);
  private readonly productsApi = inject(ProductsApiService);
  private readonly ordersApi = inject(OrdersApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private focusedId: string | null = null;
  private productCreationKey: string | null = null;

  ngOnInit(): void {
    this.quotesService.load();
    this.loadCredit();
    this.quotesService.createDialogRequested$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.openCreateDialog());
    this.route.queryParamMap.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      this.consumeFocus(params.get('focus'));
      this.consumeProductCreation(
        params.get('create'),
        params.get('productId'),
        params.get('quantity'),
      );
    });
  }

  readonly loading = this.quotesService.loading;
  readonly creating = this.quotesService.creating;
  readonly quotes = this.quotesService.quotes;
  readonly totalElements = this.quotesService.totalElements;
  readonly currentPage = this.quotesService.currentPage;
  readonly pageSize = this.quotesService.pageSize;
  readonly detail = this.quotesService.detail;
  readonly detailDialogVisible = this.quotesService.detailDialogVisible;
  readonly createDialogVisible = this.quotesService.createDialogVisible;
  readonly searchTerm = this.quotesService.searchTerm;
  readonly filterStatus = this.quotesService.filterStatus;
  readonly dateFrom = this.quotesService.dateFrom;

  readonly pendingQuotes = this.quotesService.summaryPending;
  readonly quotesTotal = this.quotesService.summaryTotalAmount;
  readonly dateTo = this.quotesService.dateTo;
  readonly dateFromDate = signal<Date | null>(null);
  readonly dateToDate = signal<Date | null>(null);

  readonly products = signal<PortalProduct[]>([]);
  readonly productSelectorVisible = signal(false);
  readonly selectorTargetLineIndex = signal<number | null>(null);
  readonly notes = signal('');
  readonly lines = signal<FormLine[]>([this.emptyLine()]);
  readonly isEditing = signal(false);
  readonly editingQuoteId = signal<string | null>(null);
  readonly credit = signal<PortalCreditStatus | null>(null);
  readonly cancelDialogVisible = signal(false);
  readonly cancelTargetId = signal<string | null>(null);

  readonly draftTotal = computed(() =>
    this.lines().reduce((sum, l) => sum + l.quantity * l.unitPrice, 0),
  );

  readonly selectorExcludedProductIds = computed(() => {
    const target = this.selectorTargetLineIndex();
    return this.lines()
      .filter((_, index) => index !== target)
      .map((line) => line.product?.id)
      .filter((id): id is string => Boolean(id));
  });

  readonly activeFilterCount = computed(() => {
    let count = 0;
    const statuses = this.filterStatus();
    const isDefault =
      statuses.length === QUOTES_DEFAULT_FILTER_STATUSES.length &&
      [...statuses]
        .sort()
        .every((value, index) => value === [...QUOTES_DEFAULT_FILTER_STATUSES].sort()[index]);
    if (statuses.length > 0 && !isDefault) count++;
    if (this.dateFrom() || this.dateTo()) count++;
    return count;
  });

  readonly hasActiveFilters = computed(
    () =>
      Boolean(this.searchTerm()) ||
      (this.filterStatus().length > 0 &&
        !(
          this.filterStatus().length === QUOTES_DEFAULT_FILTER_STATUSES.length &&
          [...this.filterStatus()]
            .sort()
            .every((value, index) => value === [...QUOTES_DEFAULT_FILTER_STATUSES].sort()[index])
        )) ||
      Boolean(this.dateFrom()) ||
      Boolean(this.dateTo()),
  );

  readonly emptyConfig = computed(() => {
    if (this.hasActiveFilters()) {
      return {
        icon: 'pi pi-file-edit',
        title: 'Sin resultados',
        message: 'No encontramos resultados para tu búsqueda o filtros actuales.',
      };
    }
    return {
      icon: 'pi pi-file-edit',
      title: 'No hay presupuestos',
      message: 'Tus presupuestos aparecerán aquí cuando los tengas.',
    };
  });

  readonly statusOptions = [
    { label: 'Borrador', value: 'DRAFT' },
    { label: 'Borrador por Cliente', value: 'CUSTOMER_DRAFT' },
    { label: 'Convertido a Pedido', value: 'CONVERTED_TO_ORDER' },
    { label: 'Convertido a Factura', value: 'CONVERTED_TO_INVOICE' },
    { label: 'Cancelado', value: 'CANCELLED' },
  ];

  readonly getStatusLabel = getStatusLabel;

  private emptyLine(): FormLine {
    return { product: null, quantity: 1, unitPrice: 0 };
  }

  loadCredit(): void {
    this.ordersApi.getCredit().subscribe({
      next: (credit) => this.credit.set(credit),
      error: () => this.credit.set(null),
    });
  }

  openCreateDialog(): void {
    this.loadCredit();
    this.isEditing.set(false);
    this.editingQuoteId.set(null);
    this.notes.set('');
    this.lines.set([]);
    this.selectorTargetLineIndex.set(null);
    this.productSelectorVisible.set(true);
  }

  openEditDialog(id: string): void {
    this.loadCredit();
    this.isEditing.set(true);
    this.editingQuoteId.set(id);
    this.loadingOverlay.show();
    this.ensureProductsThenOpen(() => {
      this.quotesService
        .loadQuoteForEdit(id)
        .pipe(finalize(() => this.loadingOverlay.hide()))
        .subscribe((detail) => {
          this.notes.set(detail.notes ?? '');
          const productMap = new Map(this.products().map((p) => [p.id, p]));
          this.lines.set(
            detail.lines.map((l) => ({
              product: productMap.get(l.productId) ?? null,
              quantity: l.quantity,
              unitPrice: l.unitPrice,
            })),
          );
          if (this.lines().length === 0) {
            this.lines.set([this.emptyLine()]);
          }
          this.quotesService.openCreateDialog();
        });
    });
  }

  private ensureProductsThenOpen(after?: () => void): void {
    if (this.products().length > 0) {
      if (after) {
        after();
      } else {
        this.quotesService.openCreateDialog();
      }
      return;
    }
    this.productsApi.list(undefined, undefined, 0, 100).subscribe((response) => {
      this.products.set(response.content);
      if (after) {
        after();
      } else {
        this.quotesService.openCreateDialog();
      }
    });
  }

  private consumeProductCreation(
    action: string | null,
    productId: string | null,
    rawQuantity: string | null,
  ): void {
    if (action !== 'product' || !productId) return;
    const quantity = Math.max(Number.parseInt(rawQuantity ?? '1', 10) || 1, 1);
    const key = `${productId}:${quantity}`;
    if (key === this.productCreationKey) return;
    this.productCreationKey = key;
    this.loadCredit();
    this.ensureProductsThenOpen(() => {
      const product = this.products().find((item) => item.id === productId);
      if (!product) {
        void this.clearProductCreationParams();
        return;
      }
      this.isEditing.set(false);
      this.editingQuoteId.set(null);
      this.notes.set('');
      this.lines.set([
        {
          product,
          quantity: Math.min(quantity, Math.max(product.availableStock, 1)),
          unitPrice: product.price,
        },
      ]);
      this.quotesService.openCreateDialog();
      void this.clearProductCreationParams();
    });
  }

  private clearProductCreationParams(): Promise<boolean> {
    return this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { create: null, productId: null, quantity: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  addLine(): void {
    this.selectorTargetLineIndex.set(null);
    this.productSelectorVisible.set(true);
  }

  openProductSelectorForLine(index: number): void {
    this.selectorTargetLineIndex.set(index);
    this.productSelectorVisible.set(true);
  }

  onProductSelected(results: ProductSelectorResult[]): void {
    const target = this.selectorTargetLineIndex();
    const usedIds = new Set(
      this.lines()
        .filter((_, index) => index !== target)
        .map((line) => line.product?.id)
        .filter((id): id is string => Boolean(id)),
    );
    let hasDuplicate = false;
    const newLines: FormLine[] = [];
    for (const result of results) {
      if (usedIds.has(result.product.id)) {
        hasDuplicate = true;
        continue;
      }
      usedIds.add(result.product.id);
      newLines.push({
        product: result.product,
        quantity: Math.min(result.quantity, Math.max(result.product.availableStock, 1)),
        unitPrice: result.product.price,
      });
    }
    if (newLines.length === 0) {
      if (hasDuplicate) {
        this.quotesService.notify(QUOTES_MESSAGES.duplicateProductError);
      }
      return;
    }
    if (hasDuplicate) {
      this.quotesService.notify(QUOTES_MESSAGES.duplicateProductError);
    }
    if (target === null) {
      this.lines.update((list) => [...list, ...newLines]);
    } else {
      this.lines.update((list) => {
        const updated = [...list];
        const [first, ...rest] = newLines;
        updated[target] = first;
        return [...updated, ...rest];
      });
    }
    this.selectorTargetLineIndex.set(null);
    if (!this.createDialogVisible()) {
      this.loadCredit();
      this.quotesService.openCreateDialog();
    }
  }

  removeLine(index: number): void {
    this.lines.update((list) => list.filter((_, i) => i !== index));
  }

  updateLineQuantity(index: number, quantity: number | null): void {
    this.lines.update((list) =>
      list.map((line, i) => (i === index ? { ...line, quantity: quantity ?? 0 } : line)),
    );
  }

  canSubmit(): boolean {
    return (
      this.lines().length > 0 &&
      this.lines().every(
        (line) =>
          line.product !== null &&
          line.quantity > 0 &&
          line.quantity <= line.product.availableStock,
      )
    );
  }

  submit(): void {
    if (!this.canSubmit()) {
      this.quotesService.notify(QUOTES_MESSAGES.validationError);
      return;
    }
    const currentLines = this.lines().filter((l) => l.product !== null);
    const request = {
      notes: this.notes().trim() || undefined,
      lines: currentLines.map((l) => ({
        productId: l.product!.id,
        quantity: l.quantity,
        unitPrice: l.unitPrice,
      })),
    };
    if (this.isEditing() && this.editingQuoteId()) {
      this.quotesService.updateQuote(this.editingQuoteId()!, request);
    } else {
      this.quotesService.create(request);
    }
  }

  onSearch(value: string): void {
    this.quotesService.onSearch(value);
  }

  onStatusFilterChange(value: string[] | null): void {
    this.quotesService.onStatusFilterChange(value);
  }

  openDetail(id: string): void {
    this.quotesService.openDetail(id);
  }

  openQuotePdf(id: string): void {
    const detail = this.detail();
    const number =
      detail?.id === id
        ? detail.quoteNumber
        : this.quotes().find((item) => item.id === id)?.quoteNumber;
    this.pdfViewerService.open({
      url: `${environment.apiUrl}/portal/quotes/${id}/pdf`,
      title: 'Reporte de Presupuesto',
      fileName: number ? `presupuesto-${number}.pdf` : 'presupuesto.pdf',
    });
  }

  actionsFor(quote: PortalQuoteList): ListAction[] {
    const actions: ListAction[] = [
      { label: 'Ver detalle', icon: 'pi pi-eye', command: () => this.openDetail(quote.id) },
      {
        label: 'Ver reporte de presupuesto',
        icon: 'pi pi-file-pdf',
        command: () => this.openQuotePdf(quote.id),
      },
    ];
    if (this.isDraft(quote.status)) {
      actions.push(
        { label: 'Editar', icon: 'pi pi-pencil', command: () => this.editQuote(quote.id) },
        {
          label: 'Cancelar',
          icon: 'pi pi-trash',
          command: () => this.cancelQuote(quote.id),
          danger: true,
        },
      );
    }
    return actions;
  }

  closeDetail(): void {
    this.detailDialogVisible.set(false);
    void this.clearFocus();
  }

  private consumeFocus(focus: string | null): void {
    if (!focus) {
      this.focusedId = null;
      return;
    }
    if (focus === this.focusedId) return;
    this.focusedId = focus;
    this.openDetail(focus);
    void this.clearFocus();
  }

  async clearFocus(): Promise<void> {
    try {
      const cleared = await this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { focus: null },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
      if (!cleared) await this.reconcileFocusCleanup();
    } catch {
      await this.reconcileFocusCleanup();
    }
  }

  private async reconcileFocusCleanup(): Promise<void> {
    await Promise.resolve();
    const cleanupTree = this.router.createUrlTree([], {
      relativeTo: this.route,
      queryParams: { focus: null },
      queryParamsHandling: 'merge',
    });
    try {
      const reconciled = await this.router.navigateByUrl(cleanupTree, { replaceUrl: true });
      if (!reconciled) clearNotificationFocusFromUrl(this.location);
    } catch {
      clearNotificationFocusFromUrl(this.location);
    }
  }

  isDraft(status: string): boolean {
    return status === 'DRAFT' || status === 'CUSTOMER_DRAFT';
  }

  editQuote(id: string): void {
    this.openEditDialog(id);
  }

  cancelQuote(id: string): void {
    this.cancelTargetId.set(id);
    this.cancelDialogVisible.set(true);
  }

  confirmCancelQuote(reason: string): void {
    const id = this.cancelTargetId();
    if (id) {
      this.quotesService.cancelQuote(id, reason);
    }
    this.cancelTargetId.set(null);
    this.cancelDialogVisible.set(false);
  }

  statusSeverity(status: string): StatusSeverity {
    const map: Record<string, StatusSeverity> = {
      DRAFT: 'secondary',
      CUSTOMER_DRAFT: 'warn',
      CONVERTED_TO_ORDER: 'success',
      CONVERTED_TO_INVOICE: 'success',
      CONVERTED: 'success',
      EXPIRED: 'warn',
      CANCELLED: 'danger',
    };
    return map[status] ?? 'info';
  }

  onDateFromChange(value: Date | null): void {
    this.dateFromDate.set(value);
    const from = value ? this.formatDate(value) : '';
    this.quotesService.onDateFilterChange(from, this.dateTo());
  }

  onDateToChange(value: Date | null): void {
    this.dateToDate.set(value);
    const to = value ? this.formatDate(value) : '';
    this.quotesService.onDateFilterChange(this.dateFrom(), to);
  }

  clearFilters(): void {
    this.dateFromDate.set(null);
    this.dateToDate.set(null);
    this.quotesService.clearFilters();
  }

  onMobilePageChange(event: PaginatorState): void {
    this.quotesService.onPageChange(event.first ?? 0, event.rows ?? this.pageSize());
  }

  onPageChange(event: TablePageEvent): void {
    this.quotesService.onPageChange(event.first, event.rows);
  }

  parseDate(dateStr: string): Date {
    return new Date(dateStr + 'T00:00:00');
  }

  private formatDate(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}
