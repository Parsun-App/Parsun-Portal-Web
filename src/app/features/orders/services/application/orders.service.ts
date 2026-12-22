import { Injectable, inject, signal } from '@angular/core';
import { MessageService } from 'primeng/api';
import { LoadingOverlayService } from '@core/loading/loading-overlay.service';
import { Subject, catchError, of, tap, finalize } from 'rxjs';
import {
  OrdersApiService,
  CreateOrderRequest,
  UpdateOrderRequest,
  PortalCreditStatus,
} from '@features/orders/services/api/orders-api.service';
import type { OrderPaymentRequest } from '@features/payments/services/api/payments-api.service';
import { PortalOrderList, PortalOrderDetail } from '@features/orders/models';
import { ORDERS_MESSAGES } from '@features/orders/messages/orders.messages';
import type { PagedResponse } from '@shared/models';

const SEARCH_DEBOUNCE_MS = 300;
export const ORDERS_DEFAULT_FILTER_STATUSES: readonly string[] = [
  'DRAFT',
  'CUSTOMER_DRAFT',
  'CONFIRMED',
];
const EMPTY_PAGE: PagedResponse<PortalOrderList> = {
  content: [],
  totalElements: 0,
  totalPages: 0,
  size: 10,
  number: 0,
  first: true,
  last: true,
  empty: true,
};

@Injectable({ providedIn: 'root' })
export class OrdersService {
  private readonly api = inject(OrdersApiService);
  private readonly messageService = inject(MessageService);
  private readonly loadingOverlay = inject(LoadingOverlayService);
  private loadTimer: ReturnType<typeof setTimeout> | null = null;

  readonly loading = signal(false);
  readonly creating = signal(false);
  readonly orders = signal<PortalOrderList[]>([]);
  readonly totalElements = signal(0);
  readonly currentPage = signal(0);
  readonly pageSize = signal(10);
  readonly summaryPending = signal(0);
  readonly summaryTotalAmount = signal(0);
  readonly credit = signal<PortalCreditStatus | null>(null);
  readonly detail = signal<PortalOrderDetail | null>(null);
  readonly detailDialogVisible = signal(false);
  readonly createDialogVisible = signal(false);
  readonly createDialogRequested$ = new Subject<void>();
  readonly created$ = new Subject<void>();
  readonly searchTerm = signal('');
  readonly filterStatus = signal<string[]>([...ORDERS_DEFAULT_FILTER_STATUSES]);
  readonly dateFrom = signal('');
  readonly dateTo = signal('');

  constructor() {
    this.load();
  }

  load(): void {
    this.orders.set([]);
    this.detail.set(null);
    this.detailDialogVisible.set(false);
    this.loading.set(true);
    this.api
      .list(this.buildParams(), this.currentPage(), this.pageSize())
      .pipe(
        tap((response) => {
          this.orders.set(response.content);
          this.totalElements.set(response.totalElements);
          this.loading.set(false);
        }),
        catchError(() => {
          this.loading.set(false);
          this.messageService.add(ORDERS_MESSAGES.loadError);
          return of(EMPTY_PAGE);
        }),
      )
      .subscribe();
    this.loadSummary();
  }

  loadCredit(): void {
    this.api
      .getCredit()
      .pipe(
        tap((credit) => this.credit.set(credit)),
        catchError(() => of(null)),
      )
      .subscribe();
  }

  loadSummary(): void {
    this.api
      .getSummary(this.buildParams())
      .pipe(
        tap((summary) => {
          this.summaryPending.set(summary.pendingCount);
          this.summaryTotalAmount.set(summary.totalAmount);
        }),
        catchError(() => of(null)),
      )
      .subscribe();
  }

  onPageChange(first: number, rows: number): void {
    this.currentPage.set(Math.floor(first / rows));
    this.pageSize.set(rows);
    this.load();
  }

  private buildParams(): {
    search?: string;
    statuses?: string[];
    dateFrom?: string;
    dateTo?: string;
  } {
    const params: {
      search?: string;
      statuses?: string[];
      dateFrom?: string;
      dateTo?: string;
    } = {};
    const search = this.searchTerm();
    const statuses = this.filterStatus();
    const from = this.dateFrom();
    const to = this.dateTo();
    if (search) params.search = search;
    if (statuses.length > 0) params.statuses = statuses;
    if (from) params.dateFrom = from;
    if (to) params.dateTo = to;
    return params;
  }

  scheduleLoad(): void {
    if (this.loadTimer) clearTimeout(this.loadTimer);
    this.loadTimer = setTimeout(() => this.load(), SEARCH_DEBOUNCE_MS);
  }

  onSearch(value: string): void {
    this.searchTerm.set(value);
    this.currentPage.set(0);
    this.scheduleLoad();
  }

  onStatusFilterChange(value: string[] | null): void {
    this.filterStatus.set(value ?? []);
    this.currentPage.set(0);
    this.load();
  }

  onDateFilterChange(from: string, to: string): void {
    this.dateFrom.set(from);
    this.dateTo.set(to);
    this.currentPage.set(0);
    this.load();
  }

  clearFilters(): void {
    this.searchTerm.set('');
    this.filterStatus.set([...ORDERS_DEFAULT_FILTER_STATUSES]);
    this.dateFrom.set('');
    this.dateTo.set('');
    this.currentPage.set(0);
    this.load();
  }

  openDetail(id: string): void {
    this.loadingOverlay.show();
    this.api
      .getById(id)
      .pipe(
        tap((detail) => {
          this.detail.set(detail);
          this.detailDialogVisible.set(true);
        }),
        catchError(() => {
          this.messageService.add(ORDERS_MESSAGES.detailError);
          return of(null as unknown as PortalOrderDetail);
        }),
        finalize(() => this.loadingOverlay.hide()),
      )
      .subscribe();
  }

  closeDetail(): void {
    this.detailDialogVisible.set(false);
  }

  openCreateDialog(): void {
    this.loadCredit();
    this.createDialogVisible.set(true);
  }

  requestCreateDialog(): void {
    this.createDialogRequested$.next();
  }

  closeCreateDialog(): void {
    if (this.creating()) return;
    this.createDialogVisible.set(false);
  }

  notify(message: { severity: string; summary: string; detail: string }): void {
    this.messageService.add(message);
  }

  loadOrderForEdit(id: string) {
    return this.api.getById(id);
  }

  create(
    request: CreateOrderRequest,
    payment?: { request: OrderPaymentRequest; files: File[] },
  ): void {
    this.creating.set(true);
    this.api
      .create(request)
      .pipe(
        tap((detail) => {
          if (payment) {
            this.attachPaymentAndFinish(detail.id, payment, false);
            return;
          }
          this.finishCreate();
        }),
        catchError(() => {
          this.creating.set(false);
          this.messageService.add(ORDERS_MESSAGES.createError);
          return of(null);
        }),
      )
      .subscribe();
  }

  updateOrder(
    id: string,
    request: UpdateOrderRequest,
    payment?: { request: OrderPaymentRequest; files: File[] },
  ): void {
    this.creating.set(true);
    this.api
      .update(id, request)
      .pipe(
        tap(() => {
          if (payment) {
            this.attachPaymentAndFinish(id, payment, true);
            return;
          }
          this.finishUpdate();
        }),
        catchError(() => {
          this.creating.set(false);
          this.messageService.add(ORDERS_MESSAGES.updateError);
          return of(null);
        }),
      )
      .subscribe();
  }

  private attachPaymentAndFinish(
    orderId: string,
    payment: { request: OrderPaymentRequest; files: File[] },
    editing: boolean,
  ): void {
    const files = payment.files.length ? payment.files : undefined;
    this.api.attachPayment(orderId, payment.request, files).subscribe({
      next: () => {
        this.messageService.add(ORDERS_MESSAGES.paymentSuccess);
        if (editing) {
          this.finishUpdate();
        } else {
          this.finishCreate();
        }
      },
      error: () => {
        this.creating.set(false);
        this.messageService.add(ORDERS_MESSAGES.paymentError);
        this.load();
      },
    });
  }

  private finishCreate(): void {
    this.creating.set(false);
    this.createDialogVisible.set(false);
    this.messageService.add(ORDERS_MESSAGES.createSuccess);
    this.loadCredit();
    this.load();
    this.created$.next();
  }

  private finishUpdate(): void {
    this.creating.set(false);
    this.createDialogVisible.set(false);
    this.messageService.add(ORDERS_MESSAGES.updateSuccess);
    this.loadCredit();
    this.load();
  }

  confirmOrder(id: string): void {
    this.api
      .confirm(id)
      .pipe(
        tap(() => {
          this.messageService.add(ORDERS_MESSAGES.confirmSuccess);
          this.load();
        }),
        catchError(() => {
          this.messageService.add(ORDERS_MESSAGES.confirmError);
          return of(void 0);
        }),
      )
      .subscribe();
  }

  cancelOrder(id: string, reason: string): void {
    this.api
      .cancel(id, reason)
      .pipe(
        tap(() => {
          this.detailDialogVisible.set(false);
          this.messageService.add(ORDERS_MESSAGES.cancelSuccess);
          this.load();
        }),
        catchError(() => {
          this.messageService.add(ORDERS_MESSAGES.cancelError);
          return of(void 0);
        }),
      )
      .subscribe();
  }
}
