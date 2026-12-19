import { Injectable, inject, signal } from '@angular/core';
import { MessageService } from 'primeng/api';
import { LoadingOverlayService } from '@core/loading/loading-overlay.service';
import { Subject, catchError, of, tap, finalize } from 'rxjs';
import {
  QuotesApiService,
  CreateQuoteRequest,
  UpdateQuoteRequest,
} from '@features/quotes/services/api/quotes-api.service';
import { PortalQuoteList, PortalQuoteDetail } from '@features/quotes/models';
import { QUOTES_MESSAGES } from '@features/quotes/messages/quotes.messages';
import type { PagedResponse } from '@shared/models';

const SEARCH_DEBOUNCE_MS = 300;
export const QUOTES_DEFAULT_FILTER_STATUSES: readonly string[] = ['DRAFT', 'CUSTOMER_DRAFT'];
const EMPTY_PAGE: PagedResponse<PortalQuoteList> = {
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
export class QuotesService {
  private readonly api = inject(QuotesApiService);
  private readonly messageService = inject(MessageService);
  private readonly loadingOverlay = inject(LoadingOverlayService);
  private loadTimer: ReturnType<typeof setTimeout> | null = null;

  readonly loading = signal(false);
  readonly creating = signal(false);
  readonly quotes = signal<PortalQuoteList[]>([]);
  readonly totalElements = signal(0);
  readonly currentPage = signal(0);
  readonly pageSize = signal(10);
  readonly summaryPending = signal(0);
  readonly summaryTotalAmount = signal(0);
  readonly detail = signal<PortalQuoteDetail | null>(null);
  readonly detailDialogVisible = signal(false);
  readonly createDialogVisible = signal(false);
  readonly createDialogRequested$ = new Subject<void>();
  readonly created$ = new Subject<void>();
  readonly searchTerm = signal('');
  readonly filterStatus = signal<string[]>([...QUOTES_DEFAULT_FILTER_STATUSES]);
  readonly dateFrom = signal('');
  readonly dateTo = signal('');

  constructor() {
    this.load();
  }

  load(): void {
    this.quotes.set([]);
    this.detail.set(null);
    this.detailDialogVisible.set(false);
    this.loading.set(true);
    this.api
      .list(this.buildParams(), this.currentPage(), this.pageSize())
      .pipe(
        tap((response) => {
          this.quotes.set(response.content);
          this.totalElements.set(response.totalElements);
          this.loading.set(false);
        }),
        catchError(() => {
          this.loading.set(false);
          this.messageService.add(QUOTES_MESSAGES.loadError);
          return of(EMPTY_PAGE);
        }),
      )
      .subscribe();
    this.loadSummary();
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
    this.filterStatus.set([...QUOTES_DEFAULT_FILTER_STATUSES]);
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
          this.messageService.add(QUOTES_MESSAGES.detailError);
          return of(null as unknown as PortalQuoteDetail);
        }),
        finalize(() => this.loadingOverlay.hide()),
      )
      .subscribe();
  }

  loadQuoteForEdit(id: string) {
    return this.api.getById(id);
  }

  closeDetail(): void {
    this.detailDialogVisible.set(false);
  }

  openCreate(): void {
    this.createDialogVisible.set(true);
  }

  openCreateDialog(): void {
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

  create(request: CreateQuoteRequest): void {
    this.creating.set(true);
    this.api
      .create(request)
      .pipe(
        tap(() => {
          this.creating.set(false);
          this.createDialogVisible.set(false);
          this.messageService.add(QUOTES_MESSAGES.createSuccess);
          this.load();
          this.created$.next();
        }),
        catchError(() => {
          this.creating.set(false);
          this.messageService.add(QUOTES_MESSAGES.createError);
          return of(null);
        }),
      )
      .subscribe();
  }

  cancelQuote(id: string, reason: string): void {
    this.api
      .cancel(id, reason)
      .pipe(
        tap(() => {
          this.detailDialogVisible.set(false);
          this.messageService.add(QUOTES_MESSAGES.cancelSuccess);
          this.load();
        }),
        catchError(() => {
          this.messageService.add(QUOTES_MESSAGES.cancelError);
          return of(null);
        }),
      )
      .subscribe();
  }

  updateQuote(id: string, request: UpdateQuoteRequest): void {
    this.creating.set(true);
    this.api
      .update(id, request)
      .pipe(
        tap(() => {
          this.creating.set(false);
          this.createDialogVisible.set(false);
          this.messageService.add(QUOTES_MESSAGES.updateSuccess);
          this.load();
        }),
        catchError(() => {
          this.creating.set(false);
          this.messageService.add(QUOTES_MESSAGES.updateError);
          return of(null);
        }),
      )
      .subscribe();
  }
}
