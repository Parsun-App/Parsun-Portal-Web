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
  OrdersService,
  ORDERS_DEFAULT_FILTER_STATUSES,
} from '@features/orders/services/application/orders.service';
import { LoadingOverlayService } from '@core/loading/loading-overlay.service';
import { PdfViewerDialogComponent, PdfViewerService } from '@core/pdf-viewer';
import { environment } from '@env/environment';
import { PortalOrderList } from '@features/orders/models';
import { ProductsApiService } from '@features/products/services/api/products-api.service';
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
import { OrderDetailDialogComponent } from '@features/orders/components/order-detail-dialog/order-detail-dialog.component';
import { OrderFormDialogComponent } from '@features/orders/components/order-form-dialog/order-form-dialog.component';
import { ProductSelectorDialogComponent } from '@features/products/components/product-selector-dialog/product-selector-dialog.component';
import { CancelReasonDialogComponent } from '@shared/components/cancel-reason-dialog/cancel-reason-dialog.component';
import {
  PaymentSplitDialogComponent,
  PaymentSplitSubmission,
} from '@features/payments/components/payment-split-dialog/payment-split-dialog.component';
import {
  PaymentsApiService,
  PaymentMethod,
} from '@features/payments/services/api/payments-api.service';

import { ORDERS_MESSAGES } from '@features/orders/messages/orders.messages';
import { clearNotificationFocusFromUrl } from '@shared/utils/notification-focus-url';

type StatusSeverity = 'info' | 'success' | 'danger' | 'warn' | 'secondary' | 'contrast' | undefined;

interface FormLine {
  product: PortalProduct | null;
  quantity: number;
  unitPrice: number;
}

@Component({
  selector: 'app-orders-page',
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
    OrderDetailDialogComponent,
    OrderFormDialogComponent,
    ProductSelectorDialogComponent,
    PageHeaderComponent,
    PdfViewerDialogComponent,
    CancelReasonDialogComponent,
    PaymentSplitDialogComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './orders-page.component.html',
})
export class OrdersPageComponent implements OnInit {
  private readonly destroy$ = new Subject<void>();
  readonly colors = PORTAL_MODULE_COLORS;
  private readonly ordersService = inject(OrdersService);
  private readonly loadingOverlay = inject(LoadingOverlayService);
  private readonly pdfViewerService = inject(PdfViewerService);
  private readonly productsApi = inject(ProductsApiService);
  private readonly paymentsApi = inject(PaymentsApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private focusedId: string | null = null;
  private productCreationKey: string | null = null;

  ngOnInit(): void {
    this.ordersService.load();
    this.ordersService.loadCredit?.();
    this.ordersService.createDialogRequested$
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

  readonly loading = this.ordersService.loading;
  readonly creating = this.ordersService.creating;
  readonly orders = this.ordersService.orders;
  readonly totalElements = this.ordersService.totalElements;
  readonly currentPage = this.ordersService.currentPage;
  readonly pageSize = this.ordersService.pageSize;
  readonly detail = this.ordersService.detail;
  readonly detailDialogVisible = this.ordersService.detailDialogVisible;
  readonly createDialogVisible = this.ordersService.createDialogVisible;
  readonly searchTerm = this.ordersService.searchTerm;

  readonly pendingOrders = this.ordersService.summaryPending;
  readonly ordersTotal = this.ordersService.summaryTotalAmount;
  readonly filterStatus = this.ordersService.filterStatus;
  readonly dateFrom = this.ordersService.dateFrom;
  readonly dateTo = this.ordersService.dateTo;
  readonly dateFromDate = signal<Date | null>(null);
  readonly dateToDate = signal<Date | null>(null);

  readonly products = signal<PortalProduct[]>([]);
  readonly productSelectorVisible = signal(false);
  readonly selectorTargetLineIndex = signal<number | null>(null);
  readonly notes = signal('');
  readonly lines = signal<FormLine[]>([this.emptyLine()]);
  readonly isEditing = signal(false);
  readonly editingOrderId = signal<string | null>(null);
  readonly cancelDialogVisible = signal(false);
  readonly cancelTargetId = signal<string | null>(null);
  readonly credit = computed(() => this.ordersService.credit?.() ?? null);
  readonly existingPaymentAmount = signal(0);
  readonly attachedPayment = signal<PaymentSplitSubmission | null>(null);
  readonly orderPaymentDialogVisible = signal(false);
  readonly paymentMethods = signal<PaymentMethod[]>([]);

  readonly draftTotal = computed(() =>
    this.lines().reduce((sum, l) => sum + l.quantity * l.unitPrice, 0),
  );

  readonly orderShortfall = computed(() => {
    const credit = this.credit();
    if (!credit) return 0;
    return Math.max(0, this.draftTotal() - credit.availableCredit);
  });

  readonly remainingMissingPayment = computed(() =>
    Math.max(
      0,
      this.orderShortfall() - this.existingPaymentAmount() - (this.attachedPayment()?.amount ?? 0),
    ),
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
      statuses.length === ORDERS_DEFAULT_FILTER_STATUSES.length &&
      [...statuses]
        .sort()
        .every((value, index) => value === [...ORDERS_DEFAULT_FILTER_STATUSES].sort()[index]);
    if (statuses.length > 0 && !isDefault) count++;
    if (this.dateFrom() || this.dateTo()) count++;
    return count;
  });

  readonly hasActiveFilters = computed(
    () =>
      Boolean(this.searchTerm()) ||
      (this.filterStatus().length > 0 &&
        !(
          this.filterStatus().length === ORDERS_DEFAULT_FILTER_STATUSES.length &&
          [...this.filterStatus()]
            .sort()
            .every((value, index) => value === [...ORDERS_DEFAULT_FILTER_STATUSES].sort()[index])
        )) ||
      Boolean(this.dateFrom()) ||
      Boolean(this.dateTo()),
  );

  readonly emptyConfig = computed(() => {
    if (this.hasActiveFilters()) {
      return {
        icon: 'pi pi-shopping-cart',
        title: 'Sin resultados',
        message: 'No encontramos resultados para tu búsqueda o filtros actuales.',
      };
    }
    return {
      icon: 'pi pi-shopping-cart',
      title: 'No hay pedidos',
      message: 'Tus pedidos aparecerán aquí cuando los tengas.',
    };
  });

  readonly statusOptions = [
    { label: 'Borrador', value: 'DRAFT' },
    { label: 'Borrador de Cliente', value: 'CUSTOMER_DRAFT' },
    { label: 'Confirmado', value: 'CONFIRMED' },
    { label: 'Facturado', value: 'INVOICED' },
    { label: 'Cancelado', value: 'CANCELLED' },
  ];

  readonly getStatusLabel = getStatusLabel;

  private emptyLine(): FormLine {
    return { product: null, quantity: 1, unitPrice: 0 };
  }

  openCreateDialog(): void {
    this.isEditing.set(false);
    this.editingOrderId.set(null);
    this.notes.set('');
    this.lines.set([]);
    this.existingPaymentAmount.set(0);
    this.attachedPayment.set(null);
    this.selectorTargetLineIndex.set(null);
    this.ordersService.loadCredit?.();
    this.productSelectorVisible.set(true);
  }

  openEditDialog(id: string): void {
    this.isEditing.set(true);
    this.editingOrderId.set(id);
    this.attachedPayment.set(null);
    this.existingPaymentAmount.set(0);
    this.ordersService.loadCredit?.();
    this.loadingOverlay.show();
    this.ensureProductsThenOpen(() => {
      this.ordersService
        .loadOrderForEdit(id)
        .pipe(finalize(() => this.loadingOverlay.hide()))
        .subscribe((detail) => {
          this.notes.set(detail.notes ?? '');
          this.existingPaymentAmount.set(detail.attachedPaymentAmount ?? 0);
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
          this.ordersService.openCreateDialog();
        });
    });
  }

  private ensureProductsThenOpen(after?: () => void): void {
    if (this.products().length > 0) {
      if (after) {
        after();
      } else {
        this.ordersService.openCreateDialog();
      }
      return;
    }
    this.productsApi.list(undefined, undefined, 0, 100).subscribe((response) => {
      this.products.set(response.content);
      if (after) {
        after();
      } else {
        this.ordersService.openCreateDialog();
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
    this.ordersService.loadCredit?.();
    this.ensureProductsThenOpen(() => {
      const product = this.products().find((item) => item.id === productId);
      if (!product) {
        void this.clearProductCreationParams();
        return;
      }
      this.isEditing.set(false);
      this.editingOrderId.set(null);
      this.notes.set('');
      this.lines.set([
        {
          product,
          quantity: Math.min(quantity, Math.max(product.availableStock, 1)),
          unitPrice: product.price,
        },
      ]);
      this.ordersService.loadCredit?.();
      this.ordersService.openCreateDialog();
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
        this.ordersService.notify(ORDERS_MESSAGES.duplicateProductError);
      }
      return;
    }
    if (hasDuplicate) {
      this.ordersService.notify(ORDERS_MESSAGES.duplicateProductError);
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
      this.ordersService.loadCredit?.();
      this.ordersService.openCreateDialog();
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
      ) &&
      this.remainingMissingPayment() <= 0.005
    );
  }

  openOrderPaymentDialog(): void {
    if (this.paymentMethods().length === 0) {
      this.paymentsApi.getPaymentMethods().subscribe({
        next: (methods) => this.paymentMethods.set(methods),
        error: () => this.paymentMethods.set([]),
      });
    }
    this.orderPaymentDialogVisible.set(true);
  }

  clearAttachedPayment(): void {
    this.attachedPayment.set(null);
  }

  onOrderPaymentSubmitted(submission: PaymentSplitSubmission): void {
    this.attachedPayment.set(submission);
    this.orderPaymentDialogVisible.set(false);
  }

  orderPaymentMaxAmount(): number {
    return Math.max(0, this.draftTotal() - this.existingPaymentAmount());
  }

  orderPaymentInitialAmount(): number {
    const missing = this.remainingMissingPayment();
    return Math.min(
      missing > 0 ? missing : this.orderPaymentMaxAmount(),
      this.orderPaymentMaxAmount(),
    );
  }

  submit(): void {
    if (!this.canSubmit()) {
      this.ordersService.notify(ORDERS_MESSAGES.validationError);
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
    const submission = this.attachedPayment();
    const payment = submission
      ? {
          request: {
            amount: submission.amount,
            paymentDate: submission.paymentDate,
            paymentSplits: submission.paymentSplits,
            paymentMethodId: submission.paymentMethodId,
            referenceNumber: submission.referenceNumber,
          },
          files: submission.files,
        }
      : undefined;
    if (this.isEditing() && this.editingOrderId()) {
      this.ordersService.updateOrder(this.editingOrderId()!, request, payment);
    } else {
      this.ordersService.create(request, payment);
    }
  }

  onSearch(value: string): void {
    this.ordersService.onSearch(value);
  }

  onStatusFilterChange(value: string[] | null): void {
    this.ordersService.onStatusFilterChange(value);
  }

  openDetail(id: string): void {
    this.ordersService.openDetail(id);
  }

  openOrderPdf(id: string): void {
    const detail = this.detail();
    const number =
      detail?.id === id
        ? detail.orderNumber
        : this.orders().find((item) => item.id === id)?.orderNumber;
    this.pdfViewerService.open({
      url: `${environment.apiUrl}/portal/orders/${id}/pdf`,
      title: 'Reporte de Pedido',
      fileName: number ? `pedido-${number}.pdf` : 'pedido.pdf',
    });
  }

  actionsFor(order: PortalOrderList): ListAction[] {
    const actions: ListAction[] = [
      { label: 'Ver detalle', icon: 'pi pi-eye', command: () => this.openDetail(order.id) },
      {
        label: 'Ver reporte de pedido',
        icon: 'pi pi-file-pdf',
        command: () => this.openOrderPdf(order.id),
      },
    ];
    if (this.isDraft(order.status)) {
      actions.push(
        { label: 'Editar', icon: 'pi pi-pencil', command: () => this.editOrder(order.id) },
        {
          label: 'Cancelar',
          icon: 'pi pi-trash',
          command: () => this.cancelOrder(order.id),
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

  editOrder(id: string): void {
    this.openEditDialog(id);
  }

  cancelOrder(id: string): void {
    this.cancelTargetId.set(id);
    this.cancelDialogVisible.set(true);
  }

  confirmCancelOrder(reason: string): void {
    const id = this.cancelTargetId();
    if (id) {
      this.ordersService.cancelOrder(id, reason);
    }
    this.cancelTargetId.set(null);
    this.cancelDialogVisible.set(false);
  }

  statusSeverity(status: string): StatusSeverity {
    const map: Record<string, StatusSeverity> = {
      DRAFT: 'secondary',
      CUSTOMER_DRAFT: 'warn',
      CONFIRMED: 'info',
      INVOICED: 'success',
      CANCELLED: 'danger',
    };
    return map[status] ?? 'info';
  }

  onDateFromChange(value: Date | null): void {
    this.dateFromDate.set(value);
    const from = value ? this.formatDate(value) : '';
    this.ordersService.onDateFilterChange(from, this.dateTo());
  }

  onDateToChange(value: Date | null): void {
    this.dateToDate.set(value);
    const to = value ? this.formatDate(value) : '';
    this.ordersService.onDateFilterChange(this.dateFrom(), to);
  }

  clearFilters(): void {
    this.dateFromDate.set(null);
    this.dateToDate.set(null);
    this.ordersService.clearFilters();
  }

  onMobilePageChange(event: PaginatorState): void {
    this.ordersService.onPageChange(event.first ?? 0, event.rows ?? this.pageSize());
  }

  onPageChange(event: TablePageEvent): void {
    this.ordersService.onPageChange(event.first, event.rows);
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
