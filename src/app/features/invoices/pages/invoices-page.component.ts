import {
  Component,
  inject,
  computed,
  signal,
  ChangeDetectionStrategy,
  OnInit,
} from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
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
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { FileUploadModule } from 'primeng/fileupload';
import { PopoverModule } from 'primeng/popover';
import { SkeletonModule } from 'primeng/skeleton';
import { PaginatorModule } from 'primeng/paginator';
import type { PaginatorState } from 'primeng/paginator';
import { MessageService } from 'primeng/api';
import {
  InvoicesService,
  INVOICES_DEFAULT_STATUSES,
} from '@features/invoices/services/application/invoices.service';
import { LoadingOverlayService } from '@core/loading/loading-overlay.service';
import { PdfViewerDialogComponent, PdfViewerService } from '@core/pdf-viewer';
import { environment } from '@env/environment';
import { InvoicesApiService } from '@features/invoices/services/api/invoices-api.service';
import {
  PaymentsApiService,
  PaymentMethod,
} from '@features/payments/services/api/payments-api.service';
import { PortalInvoiceList } from '@features/invoices/models';
import { PortalPaymentList } from '@features/payments/models';
import { calculateAppliedBalance } from '@features/payments/utils/balance';
import { getStatusLabel } from '@shared/utils/status-labels';
import { PORTAL_MODULE_COLORS } from '@shared/utils/module-colors';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { MetricCardComponent, PageHeaderComponent } from '@shared/components/ui';
import {
  ListActionButtonsComponent,
  ListFiltersComponent,
  type ListAction,
} from '@shared/components/list';
import { InvoiceDetailDialogComponent } from '@features/invoices/components/invoice-detail-dialog/invoice-detail-dialog.component';
import {
  PaymentSplitDialogComponent,
  PaymentSplitSubmission,
} from '@features/payments/components/payment-split-dialog/payment-split-dialog.component';
import type { PaymentSplitRequest } from '@features/payments/services/api/payments-api.service';

type StatusSeverity = 'info' | 'success' | 'danger' | 'warn' | 'secondary' | 'contrast';

const sameStatusSet = (left: readonly string[], right: readonly string[]): boolean =>
  left.length === right.length && [...left].sort().join(',') === [...right].sort().join(',');

@Component({
  selector: 'app-invoices-page',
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
    SelectModule,
    DatePickerModule,
    FileUploadModule,
    PopoverModule,
    SkeletonModule,
    PaginatorModule,
    EmptyStateComponent,
    InvoiceDetailDialogComponent,
    PaymentSplitDialogComponent,
    ListFiltersComponent,
    ListActionButtonsComponent,
    MetricCardComponent,
    PageHeaderComponent,
    PdfViewerDialogComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './invoices-page.component.html',
})
export class InvoicesPageComponent implements OnInit {
  readonly colors = PORTAL_MODULE_COLORS;
  private readonly invoicesService = inject(InvoicesService);
  private readonly invoicesApi = inject(InvoicesApiService);
  private readonly paymentsApi = inject(PaymentsApiService);
  private readonly loadingOverlay = inject(LoadingOverlayService);
  private readonly pdfViewerService = inject(PdfViewerService);
  private readonly messageService = inject(MessageService);

  readonly loading = this.invoicesService.loading;
  readonly invoices = this.invoicesService.invoices;
  readonly detail = this.invoicesService.detail;
  readonly detailDialogVisible = this.invoicesService.detailDialogVisible;
  readonly searchTerm = this.invoicesService.searchTerm;
  readonly filterStatus = this.invoicesService.filterStatus;
  readonly dateFrom = this.invoicesService.dateFrom;
  readonly dateTo = this.invoicesService.dateTo;
  readonly dateFromDate = signal<Date | null>(null);
  readonly dateToDate = signal<Date | null>(null);

  readonly currentPage = this.invoicesService.currentPage;
  readonly pageSize = this.invoicesService.pageSize;
  readonly totalElements = this.invoicesService.totalElements;

  readonly summaryLoading = signal(false);
  readonly totalDebt = signal(0);
  readonly pendingCount = signal(0);
  readonly paidThisMonth = signal(0);
  readonly pendingApprovalAmount = signal(0);
  readonly availableBalance = signal(0);

  readonly payDialogVisible = signal(false);
  readonly paying = signal(false);
  readonly payInvoiceId = signal<string | null>(null);
  readonly payAmount = signal(0);
  readonly payFullAmount = signal(0);
  readonly payMethodId = signal<string | null>(null);
  readonly payDate = signal<Date | null>(new Date());
  readonly payReference = signal('');
  readonly payUseBalance = signal(false);
  readonly payFile = signal<File | null>(null);
  readonly payPendingPayment = signal<PortalPaymentList | null>(null);
  readonly paySplits = signal<PaymentSplitRequest[]>([]);
  readonly payFiles = signal<File[]>([]);
  readonly paymentMethods = signal<PaymentMethod[]>([]);

  readonly payAllDialogVisible = signal(false);
  readonly payingAll = signal(false);
  readonly payAllAmount = signal(0);
  readonly payAllMethodId = signal<string | null>(null);
  readonly payAllDate = signal<Date | null>(new Date());
  readonly payAllReference = signal('');
  readonly payAllUseBalance = signal(false);
  readonly payAllFile = signal<File | null>(null);
  readonly payAllPendingPayment = signal<PortalPaymentList | null>(null);
  readonly payAllSplits = signal<PaymentSplitRequest[]>([]);
  readonly payAllFiles = signal<File[]>([]);

  readonly appliedPayBalance = computed(() =>
    calculateAppliedBalance(this.payAmount(), this.availableBalance(), this.payUseBalance()),
  );

  readonly appliedPayAllBalance = computed(() =>
    calculateAppliedBalance(this.payAllAmount(), this.availableBalance(), this.payAllUseBalance()),
  );

  readonly canSubmitPayAll = computed(() => {
    const amount = this.payAllAmount();
    const remaining = Math.max(0, amount - this.appliedPayAllBalance());
    return (
      amount > 0 &&
      amount <= this.payableDebt() &&
      this.payAllDate() !== null &&
      (remaining === 0 ||
        (this.payAllMethodId() !== null &&
          (this.payAllReference().trim().length > 0 || this.payAllFile() !== null)))
    );
  });

  readonly payableDebt = computed(() =>
    Math.max(0, this.totalDebt() - this.pendingApprovalAmount()),
  );

  readonly isPayPartial = computed(() => this.payAmount() < this.payFullAmount());

  readonly canSubmitPay = computed(() => {
    const amount = this.payAmount();
    const remaining = Math.max(0, amount - this.appliedPayBalance());
    return (
      amount > 0 &&
      amount <= this.payFullAmount() &&
      this.payDate() !== null &&
      (remaining === 0 ||
        (this.payMethodId() !== null &&
          (this.payReference().trim().length > 0 || this.payFile() !== null)))
    );
  });

  readonly activeFilterCount = computed(() => {
    let count = 0;
    const statuses = this.filterStatus();
    if (statuses.length > 0 && !sameStatusSet(statuses, INVOICES_DEFAULT_STATUSES)) count++;
    if (this.dateFrom() || this.dateTo()) count++;
    return count;
  });

  readonly hasActiveFilters = computed(
    () =>
      Boolean(this.searchTerm()) ||
      (this.filterStatus().length > 0 &&
        !sameStatusSet(this.filterStatus(), INVOICES_DEFAULT_STATUSES)) ||
      Boolean(this.dateFrom()) ||
      Boolean(this.dateTo()),
  );

  readonly emptyConfig = computed(() => {
    if (this.hasActiveFilters())
      return {
        icon: 'pi pi-receipt',
        title: 'Sin resultados',
        message: 'No encontramos resultados para tu búsqueda o filtros actuales.',
      };
    return {
      icon: 'pi pi-receipt',
      title: 'No hay facturas',
      message: 'Tus facturas aparecerán aquí cuando los tengas.',
    };
  });

  readonly statusOptions = [
    { label: 'Pendiente de Pago', value: 'PENDING_PAYMENT' },
    { label: 'Parcialmente Pagada', value: 'PARTIALLY_PAID' },
    { label: 'Pagada', value: 'PAID' },
    { label: 'Vencida', value: 'OVERDUE' },
    { label: 'Cancelado', value: 'CANCELLED' },
  ];

  readonly getStatusLabel = getStatusLabel;

  ngOnInit(): void {
    this.invoicesService.load();
    this.loadSummary();
    this.loadPaymentMethods();
  }

  loadSummary(): void {
    this.summaryLoading.set(true);
    this.invoicesApi.getSummary().subscribe({
      next: (s) => {
        this.totalDebt.set(s.totalDebt);
        this.pendingCount.set(s.pendingCount);
        this.paidThisMonth.set(s.paidThisMonth);
        this.pendingApprovalAmount.set(s.pendingApprovalAmount);
        this.availableBalance.set(s.availableBalance ?? 0);
        this.summaryLoading.set(false);
      },
      error: () => this.summaryLoading.set(false),
    });
  }

  loadPaymentMethods(): void {
    this.paymentsApi.getPaymentMethods().subscribe({
      next: (methods) => this.paymentMethods.set(methods),
    });
  }

  openPayDialog(invoice: PortalInvoiceList): void {
    this.payInvoiceId.set(invoice.id);
    const remaining = this.invoicePayable(invoice);
    this.payFullAmount.set(remaining);
    this.payAmount.set(remaining);
    this.payMethodId.set(null);
    this.payDate.set(new Date());
    this.payReference.set('');
    this.payUseBalance.set(false);
    this.payFile.set(null);
    this.payPendingPayment.set(null);
    this.paySplits.set([]);
    this.payFiles.set([]);
    this.loadingOverlay.show();
    this.paymentsApi.checkPendingPayment(invoice.id).subscribe({
      next: (payments) => {
        this.loadingOverlay.hide();
        this.payPendingPayment.set(payments[0] ?? null);
        this.payDialogVisible.set(true);
      },
      error: () => {
        this.loadingOverlay.hide();
        this.payPendingPayment.set(null);
        this.payDialogVisible.set(true);
      },
    });
  }

  onPayFileSelected(event: { files: File[] }): void {
    this.payFile.set(event.files[0] ?? null);
  }

  onPaySubmitted(submission: PaymentSplitSubmission): void {
    this.payAmount.set(submission.amount);
    this.payDate.set(new Date(submission.paymentDate + 'T00:00:00'));
    this.payMethodId.set(submission.paymentMethodId ?? null);
    this.payReference.set(submission.referenceNumber ?? '');
    this.payUseBalance.set(submission.useBalance);
    this.paySplits.set(submission.paymentSplits);
    this.payFiles.set(submission.files);
    this.submitPay();
  }

  submitPay(): void {
    if (!this.canSubmitPay() || !this.payInvoiceId()) return;
    this.paying.set(true);
    const hasSplits = this.paySplits().length > 0;
    const request = hasSplits
      ? {
          amount: this.payAmount(),
          paymentDate: this.formatDate(this.payDate()!),
          paymentSplits: this.paySplits(),
          useBalance: this.payUseBalance(),
          balanceAmount: this.appliedPayBalance() || undefined,
        }
      : {
          amount: this.payAmount(),
          paymentMethodId: this.payMethodId() ?? undefined,
          paymentDate: this.formatDate(this.payDate()!),
          referenceNumber: this.payReference().trim() || undefined,
          useBalance: this.appliedPayBalance() > 0,
          balanceAmount: this.appliedPayBalance() || undefined,
        };
    const files = hasSplits
      ? this.payFiles().length
        ? this.payFiles()
        : undefined
      : (this.payFile() ?? undefined);
    this.paymentsApi.payInvoice(this.payInvoiceId()!, request, files).subscribe({
      next: () => {
        this.paying.set(false);
        this.payDialogVisible.set(false);
        this.messageService.add({
          severity: 'success',
          summary: 'Pago realizado',
          detail: 'La factura se pagó correctamente.',
        });
        this.invoicesService.load();
        this.loadSummary();
      },
      error: () => {
        this.paying.set(false);
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudo procesar el pago.',
        });
      },
    });
  }

  openPayAll(): void {
    this.payAllAmount.set(this.payableDebt());
    this.payAllMethodId.set(null);
    this.payAllDate.set(new Date());
    this.payAllReference.set('');
    this.payAllUseBalance.set(false);
    this.payAllFile.set(null);
    this.payAllPendingPayment.set(null);
    this.payAllSplits.set([]);
    this.payAllFiles.set([]);
    this.loadingOverlay.show();
    this.paymentsApi.checkPendingPayment().subscribe({
      next: (payments) => {
        this.loadingOverlay.hide();
        this.payAllPendingPayment.set(payments[0] ?? null);
        this.payAllDialogVisible.set(true);
      },
      error: () => {
        this.loadingOverlay.hide();
        this.payAllPendingPayment.set(null);
        this.payAllDialogVisible.set(true);
      },
    });
  }

  onPayAllFileSelected(event: { files: File[] }): void {
    this.payAllFile.set(event.files[0] ?? null);
  }

  onPayAllSubmitted(submission: PaymentSplitSubmission): void {
    this.payAllAmount.set(submission.amount);
    this.payAllDate.set(new Date(submission.paymentDate + 'T00:00:00'));
    this.payAllMethodId.set(submission.paymentMethodId ?? null);
    this.payAllReference.set(submission.referenceNumber ?? '');
    this.payAllUseBalance.set(submission.useBalance);
    this.payAllSplits.set(submission.paymentSplits);
    this.payAllFiles.set(submission.files);
    this.submitPayAll();
  }

  submitPayAll(): void {
    if (!this.canSubmitPayAll()) return;
    this.payingAll.set(true);
    const useFull = this.payAllAmount() >= this.payableDebt();
    const hasSplits = this.payAllSplits().length > 0;
    const req = hasSplits
      ? {
          paymentDate: this.formatDate(this.payAllDate()!),
          paymentSplits: this.payAllSplits(),
          useBalance: this.payAllUseBalance(),
          balanceAmount: this.appliedPayAllBalance() || undefined,
        }
      : {
          paymentMethodId: this.payAllMethodId() ?? undefined,
          referenceNumber: this.payAllReference().trim() || undefined,
          paymentDate: this.formatDate(this.payAllDate()!),
          useBalance: this.appliedPayAllBalance() > 0,
          balanceAmount: this.appliedPayAllBalance() || undefined,
        };
    const file = hasSplits
      ? this.payAllFiles().length
        ? this.payAllFiles()
        : undefined
      : (this.payAllFile() ?? undefined);
    const apiCall = useFull
      ? this.paymentsApi.payAllDebt(req, file)
      : this.paymentsApi.payPartialDebt({ ...req, amount: this.payAllAmount() }, file);
    apiCall.subscribe({
      next: () => {
        this.payingAll.set(false);
        this.payAllDialogVisible.set(false);
        this.messageService.add({
          severity: 'success',
          summary: 'Pago realizado',
          detail: 'El pago se registró correctamente.',
        });
        this.invoicesService.load();
        this.loadSummary();
      },
      error: () => {
        this.payingAll.set(false);
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudo procesar el pago.',
        });
      },
    });
  }

  onSearch(value: string): void {
    this.invoicesService.onSearch(value);
  }
  onStatusFilterChange(value: string[] | null): void {
    this.invoicesService.onStatusFilterChange(value);
  }

  onDateFromChange(value: Date | null): void {
    this.dateFromDate.set(value);
    this.invoicesService.onDateFilterChange(value ? this.formatDate(value) : '', this.dateTo());
  }
  onDateToChange(value: Date | null): void {
    this.dateToDate.set(value);
    this.invoicesService.onDateFilterChange(this.dateFrom(), value ? this.formatDate(value) : '');
  }
  clearFilters(): void {
    this.dateFromDate.set(null);
    this.dateToDate.set(null);
    this.invoicesService.clearFilters();
  }

  onMobilePageChange(event: PaginatorState): void {
    this.invoicesService.onPageChange(event.first ?? 0, event.rows ?? this.pageSize());
  }

  onPageChange(event: TablePageEvent): void {
    this.invoicesService.onPageChange(event.first, event.rows);
  }

  openDetail(id: string): void {
    this.invoicesService.openDetail(id);
  }

  openInvoicePdf(id: string): void {
    const detail = this.detail();
    const number =
      detail?.id === id
        ? detail.invoiceNumber
        : this.invoices().find((item) => item.id === id)?.invoiceNumber;
    this.pdfViewerService.open({
      url: `${environment.apiUrl}/portal/invoices/${id}/pdf`,
      title: 'Reporte de Factura',
      fileName: number ? `factura-${number}.pdf` : 'factura.pdf',
    });
  }

  actionsFor(invoice: PortalInvoiceList): ListAction[] {
    const actions: ListAction[] = [
      { label: 'Ver detalle', icon: 'pi pi-eye', command: () => this.openDetail(invoice.id) },
      {
        label: 'Ver reporte de factura',
        icon: 'pi pi-file-pdf',
        command: () => this.openInvoicePdf(invoice.id),
      },
    ];
    if (this.isPending(invoice)) {
      actions.push({
        label: 'Pagar',
        icon: 'pi pi-credit-card',
        disabled: this.invoicePayable(invoice) <= 0,
        command: () => this.openPayDialog(invoice),
      });
    }
    return actions;
  }

  invoicePayable(invoice: PortalInvoiceList): number {
    return Math.max(0, invoice.total - invoice.paidAmount - (invoice.pendingApprovalAmount || 0));
  }
  parseDate(dateStr: string): Date {
    return new Date(dateStr + 'T00:00:00');
  }

  isPending(invoice: PortalInvoiceList): boolean {
    return (
      invoice.status === 'PENDING_PAYMENT' ||
      invoice.status === 'PARTIALLY_PAID' ||
      invoice.status === 'OVERDUE'
    );
  }

  statusSeverity(status: string): StatusSeverity {
    const map: Record<string, StatusSeverity> = {
      DRAFT: 'secondary',
      PAID: 'success',
      PENDING_PAYMENT: 'info',
      PARTIALLY_PAID: 'info',
      CANCELLED: 'danger',
      OVERDUE: 'danger',
      FULLY_RETURNED: 'info',
    };
    return map[status] ?? 'info';
  }

  private formatDate(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}
