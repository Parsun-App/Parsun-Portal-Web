import { CurrencyPipe, DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  model,
  output,
  signal,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { DialogModule } from 'primeng/dialog';
import { FileUploadModule } from 'primeng/fileupload';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TextareaModule } from 'primeng/textarea';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import {
  PaymentMethod,
  PaymentSplitRequest,
} from '@features/payments/services/api/payments-api.service';
import { PortalPaymentList } from '@features/payments/models';

export interface PaymentSplitSubmission {
  amount: number;
  paymentDate: string;
  paymentSplits: PaymentSplitRequest[];
  files: File[];
  useBalance: boolean;
  balanceAmount: number;
  paymentMethodId?: string;
  referenceNumber?: string;
  notes?: string;
}

interface MethodSplitDraft {
  key: number;
  paymentMethodId: string | null;
  amount: number;
  reference: string;
  file: File | null;
}

@Component({
  selector: 'app-payment-split-dialog',
  standalone: true,
  imports: [
    ButtonModule,
    CurrencyPipe,
    DatePipe,
    DatePickerModule,
    DialogModule,
    FileUploadModule,
    FormsModule,
    InputNumberModule,
    InputTextModule,
    SelectModule,
    TextareaModule,
    ToggleSwitchModule,
  ],
  templateUrl: './payment-split-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentSplitDialogComponent {
  readonly visible = model(false);
  readonly fullAmount = input.required<number>();
  readonly initialAmount = input<number | null>(null);
  readonly fixedAmount = input(false);
  readonly advanceMode = input(false);
  readonly availableBalance = input(0);
  readonly paymentMethods = input.required<PaymentMethod[]>();
  readonly processing = input(false);
  readonly debtPayment = input(false);
  readonly title = input('Registrar pago');
  readonly submitLabel = input('Registrar pago');
  readonly pendingPayment = input<PortalPaymentList | null>(null);
  readonly submitted = output<PaymentSplitSubmission>();

  protected readonly targetTotal = signal(0);
  protected readonly amount = signal(0);
  protected readonly paymentDate = signal<Date | null>(new Date());
  protected readonly notes = signal('');
  protected readonly useBalance = signal(false);
  protected readonly balanceAmount = signal(0);
  protected readonly methodSplits = signal<MethodSplitDraft[]>([]);
  protected readonly nextKey = signal(1);

  protected readonly totalPayment = computed(
    () => Math.round((this.amount() + (this.useBalance() ? this.balanceAmount() : 0)) * 100) / 100,
  );

  protected readonly remainingBalance = computed(() =>
    Math.max(
      0,
      Math.round((this.fullAmount() - (this.useBalance() ? this.balanceAmount() : 0)) * 100) / 100,
    ),
  );

  protected readonly fullyCoveredByBalance = computed(
    () => this.useBalance() && this.amount() <= 0.005,
  );

  protected readonly maxBalance = computed(() =>
    Math.min(Math.max(this.availableBalance(), 0), Math.max(this.totalPayment(), 0)),
  );

  protected readonly totalAssigned = computed(() =>
    this.methodSplits()
      .filter((split) => split.amount > 0)
      .reduce((sum, split) => sum + split.amount, 0),
  );

  protected readonly remainingToAssign = computed(() =>
    Math.max(0, Math.round((this.amount() - this.totalAssigned()) * 100) / 100),
  );

  protected readonly canAddMethodSplit = computed(
    () => !this.fullyCoveredByBalance() && this.remainingToAssign() > 0.005,
  );

  protected readonly missingRequirements = computed<string[]>(() => {
    const missing: string[] = [];
    const total = this.totalPayment();
    const amount = this.amount();
    if (!Number.isFinite(total) || total <= 0) {
      missing.push('Indica un monto a pagar mayor a 0');
    } else if (!this.advanceMode() && total > this.fullAmount() + 0.005) {
      missing.push('El monto no puede superar el saldo pendiente');
    }
    if (!this.paymentDate()) {
      missing.push('Selecciona la fecha de pago');
    }
    if (this.useBalance() && this.balanceAmount() > this.availableBalance() + 0.005) {
      missing.push('El saldo a favor aplicado supera el disponible');
    }
    const methodSplits = this.methodSplits().filter((split) => split.amount > 0);
    for (const split of methodSplits) {
      if (!split.paymentMethodId) {
        missing.push('Selecciona un método de pago en cada forma de pago');
        break;
      }
    }
    for (const split of methodSplits) {
      if (split.amount <= 0) {
        missing.push('El monto de cada forma de pago debe ser mayor a cero');
        break;
      }
      if (!split.reference.trim() && !split.file) {
        missing.push('Indica una referencia o adjunta el comprobante en cada forma de pago');
        break;
      }
    }
    if (amount > 0 && Math.abs(this.totalAssigned() - amount) > 0.005) {
      if (this.totalAssigned() < amount) {
        missing.push('Asigna el monto total entre las formas de pago');
      } else {
        missing.push('La suma de las formas de pago supera el monto a pagar');
      }
    }
    if (amount > 0 && methodSplits.length === 0) {
      missing.push('Selecciona un método de pago');
    }
    return missing;
  });

  protected readonly valid = computed(
    () => this.missingRequirements().length === 0 && !this.processing(),
  );

  constructor() {
    effect(() => {
      const isVisible = this.visible();
      if (!isVisible) return;
      const full = this.fullAmount();
      const initial = this.initialAmount();
      untracked(() => {
        const total = this.advanceMode()
          ? Math.max(0, initial ?? 0)
          : Math.max(0, initial !== null ? Math.min(initial, full) : full);
        this.targetTotal.set(total);
        this.amount.set(total);
        this.paymentDate.set(new Date());
        this.notes.set('');
        this.useBalance.set(false);
        this.balanceAmount.set(0);
        this.nextKey.set(2);
        this.methodSplits.set(
          total > 0 || this.advanceMode()
            ? [{ key: 1, paymentMethodId: null, amount: 0, reference: '', file: null }]
            : [],
        );
      });
    });
  }

  private syncSingleMethodSplit(cashAmount: number): void {
    const cash = Math.max(0, Math.round(cashAmount * 100) / 100);
    if (cash <= 0.005) {
      this.methodSplits.set([]);
      return;
    }
    const existing = this.methodSplits();
    if (existing.length === 0) {
      const key = this.nextKey();
      this.nextKey.set(key + 1);
      this.methodSplits.set([
        {
          key,
          paymentMethodId: null,
          amount: cash,
          reference: '',
          file: null,
        },
      ]);
      return;
    }
    if (existing.length === 1) {
      this.methodSplits.set([{ ...existing[0], amount: cash }]);
    }
  }

  protected onAmountChange(value: number | null): void {
    if (this.advanceMode()) {
      const cash = Math.max(0, value ?? 0);
      this.amount.set(cash);
      this.targetTotal.set(cash);
      this.syncSingleMethodSplit(cash);
      this.clampSplitsToTotal();
      return;
    }
    const maxCash = Math.max(0, this.fullAmount() - (this.useBalance() ? this.balanceAmount() : 0));
    const cash = Math.min(Math.max(value ?? 0, 0), maxCash);
    this.amount.set(cash);
    this.targetTotal.set(cash + (this.useBalance() ? this.balanceAmount() : 0));
    this.syncSingleMethodSplit(cash);
    this.clampSplitsToTotal();
  }

  protected onUseBalanceChange(active: boolean): void {
    const total = this.totalPayment();
    this.useBalance.set(active);
    if (active) {
      const balance = Math.min(Math.max(this.availableBalance(), 0), Math.max(total, 0));
      this.balanceAmount.set(balance);
      const cash = Math.max(0, total - balance);
      this.amount.set(cash);
      this.syncSingleMethodSplit(cash);
      this.clampSplitsToTotal();
    } else {
      this.balanceAmount.set(0);
      this.amount.set(total);
      this.targetTotal.set(total);
      this.syncSingleMethodSplit(total);
      this.clampSplitsToTotal();
    }
  }

  protected onBalanceChange(value: number | null): void {
    const total = this.totalPayment();
    const balance = Math.max(
      0,
      Math.min(value ?? 0, Math.min(Math.max(this.availableBalance(), 0), total)),
    );
    this.balanceAmount.set(balance);
    const cash = Math.max(0, total - balance);
    this.amount.set(cash);
    this.targetTotal.set(total);
    this.syncSingleMethodSplit(cash);
    this.clampSplitsToTotal();
  }

  protected maxSplitAmount(key: number): number {
    const othersTotal = this.methodSplits()
      .filter((split) => split.key !== key && split.amount > 0)
      .reduce((sum, split) => sum + split.amount, 0);
    return Math.max(0, Math.round((this.amount() - othersTotal) * 100) / 100);
  }

  private clampSplitsToTotal(): void {
    let remaining = Math.max(0, Math.round(this.amount() * 100) / 100);
    this.methodSplits.update((splits) =>
      splits.map((split) => {
        const amount = Math.min(Math.max(split.amount, 0), remaining);
        remaining = Math.max(0, Math.round((remaining - amount) * 100) / 100);
        return { ...split, amount };
      }),
    );
  }

  protected addMethodSplit(): void {
    const existingTotal = this.methodSplits()
      .filter((split) => split.amount > 0)
      .reduce((sum, split) => sum + split.amount, 0);
    const remaining = Math.max(0, Math.round((this.amount() - existingTotal) * 100) / 100);
    if (remaining <= 0.005) return;
    const key = this.nextKey();
    this.nextKey.set(key + 1);
    this.methodSplits.update((splits) => [
      ...splits,
      {
        key,
        paymentMethodId: null,
        amount: 0,
        reference: '',
        file: null,
      },
    ]);
  }

  protected removeMethodSplit(key: number): void {
    this.methodSplits.update((splits) => splits.filter((split) => split.key !== key));
  }

  protected updateSplitField(
    key: number,
    patch: Partial<Pick<MethodSplitDraft, 'paymentMethodId' | 'amount' | 'reference'>>,
  ): void {
    const normalized =
      patch.amount !== undefined
        ? { ...patch, amount: Math.min(Math.max(patch.amount, 0), this.maxSplitAmount(key)) }
        : patch;
    this.methodSplits.update((splits) =>
      splits.map((split) => (split.key === key ? { ...split, ...normalized } : split)),
    );
    this.clampSplitsToTotal();
  }

  protected onFileSelect(key: number, event: { files: File[] | FileList }): void {
    const file = Array.from(event.files)[0] ?? null;
    this.methodSplits.update((splits) =>
      splits.map((split) => (split.key === key ? { ...split, file } : split)),
    );
  }

  protected removeFile(key: number): void {
    this.methodSplits.update((splits) =>
      splits.map((split) => (split.key === key ? { ...split, file: null } : split)),
    );
  }

  protected pendingSplitLabel(): string {
    const pending = this.pendingPayment();
    if (!pending) return '';
    if (pending.paymentSplits?.length) {
      return pending.paymentSplits
        .map(
          (split) =>
            `${split.paymentMethodName ?? (split.source === 'CUSTOMER_BALANCE' ? 'Saldo a favor' : 'Método')}: ${split.amount}`,
        )
        .join(' · ');
    }
    return pending.referenceNumber ?? '';
  }

  protected openVoucher(url: string | null | undefined): void {
    if (url) window.open(url, '_blank');
  }

  protected onSubmit(): void {
    if (!this.valid()) return;
    const files: File[] = [];
    const paymentSplits: PaymentSplitRequest[] = [];
    const balance = this.useBalance() ? Math.round(this.balanceAmount() * 100) / 100 : 0;
    if (balance > 0) {
      paymentSplits.push({ paymentMethodId: null, amount: balance });
    }
    let firstMethodId: string | undefined;
    let firstReference: string | undefined;
    for (const split of this.methodSplits()) {
      if (split.amount <= 0) continue;
      const reference = split.reference.trim() || undefined;
      if (!firstMethodId && split.paymentMethodId) firstMethodId = split.paymentMethodId;
      if (!firstReference && reference) firstReference = reference;
      let voucherIndex: number | undefined;
      if (split.file) {
        voucherIndex = files.length;
        files.push(split.file);
      }
      paymentSplits.push({
        paymentMethodId: split.paymentMethodId,
        amount: Math.round(split.amount * 100) / 100,
        referenceNumber: reference,
        voucherIndex,
      });
    }
    const date = this.paymentDate();
    if (!date) return;
    const total = Math.round(this.totalPayment() * 100) / 100;
    this.submitted.emit({
      amount: total,
      paymentDate: this.formatDate(date),
      paymentSplits,
      files,
      useBalance: balance > 0,
      balanceAmount: balance > 0 ? balance : 0,
      paymentMethodId: firstMethodId,
      referenceNumber: firstReference,
      notes: this.notes().trim() || undefined,
    });
  }

  protected onCancel(): void {
    this.visible.set(false);
  }

  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
