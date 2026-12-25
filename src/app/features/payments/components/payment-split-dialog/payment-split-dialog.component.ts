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

  protected readonly paymentDate = signal<Date | null>(new Date());
  protected readonly notes = signal('');
  protected readonly useBalance = signal(false);
  protected readonly balanceAmount = signal(0);
  protected readonly methodSplits = signal<MethodSplitDraft[]>([]);
  protected readonly nextKey = signal(1);

  protected readonly methodsTotal = computed(
    () =>
      Math.round(
        this.methodSplits().reduce((sum, split) => sum + Math.max(split.amount || 0, 0), 0) * 100,
      ) / 100,
  );

  protected readonly totalPayment = computed(
    () =>
      Math.round((this.methodsTotal() + (this.useBalance() ? this.balanceAmount() : 0)) * 100) /
      100,
  );

  protected readonly remainingBalance = computed(() =>
    Math.max(
      0,
      Math.round((this.fullAmount() - (this.useBalance() ? this.balanceAmount() : 0)) * 100) / 100,
    ),
  );

  protected readonly fullyCoveredByBalance = computed(
    () =>
      !this.advanceMode() &&
      this.useBalance() &&
      this.fullAmount() > 0 &&
      this.balanceAmount() >= this.fullAmount() - 0.005,
  );

  protected readonly maxBalance = computed(() =>
    Math.min(Math.max(this.availableBalance(), 0), Math.max(this.fullAmount(), 0)),
  );

  protected readonly canAddMethodSplit = computed(
    () =>
      this.advanceMode() ||
      (!this.fullyCoveredByBalance() && this.totalPayment() < this.fullAmount() - 0.005),
  );

  protected readonly missingRequirements = computed<string[]>(() => {
    const missing: string[] = [];
    const total = this.totalPayment();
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
      if (!split.reference.trim() && !split.file) {
        missing.push('Indica una referencia o adjunta el comprobante en cada forma de pago');
        break;
      }
    }
    if (total > 0.005 && methodSplits.length === 0 && !this.fullyCoveredByBalance()) {
      if (!this.useBalance() || this.balanceAmount() <= 0.005) {
        missing.push('Selecciona un método de pago');
      }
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
      untracked(() => {
        this.paymentDate.set(new Date());
        this.notes.set('');
        this.useBalance.set(false);
        this.balanceAmount.set(0);
        this.nextKey.set(2);
        this.methodSplits.set([
          { key: 1, paymentMethodId: null, amount: 0, reference: '', file: null },
        ]);
      });
    });
  }

  protected onUseBalanceChange(active: boolean): void {
    if (this.advanceMode()) return;
    this.useBalance.set(active);
    if (active) {
      const balance = Math.min(
        Math.max(this.availableBalance(), 0),
        Math.max(this.fullAmount(), 0),
      );
      this.balanceAmount.set(balance);
      this.reduceMethodSplitsForBalance();
    } else {
      this.balanceAmount.set(0);
      this.ensureMethodRow();
    }
  }

  protected onBalanceChange(value: number | null): void {
    if (this.advanceMode()) return;
    const balance = Math.max(0, Math.min(value ?? 0, this.maxBalance()));
    this.balanceAmount.set(balance);
    this.reduceMethodSplitsForBalance();
  }

  private reduceMethodSplitsForBalance(): void {
    if (this.fullyCoveredByBalance()) {
      this.methodSplits.set([]);
      return;
    }
    const allowance = Math.max(
      0,
      Math.round((this.fullAmount() - this.balanceAmount()) * 100) / 100,
    );
    let remaining = allowance;
    const next: MethodSplitDraft[] = [];
    for (const split of this.methodSplits()) {
      if (split.amount <= 0) {
        next.push(split);
        continue;
      }
      const kept = Math.min(split.amount, remaining);
      remaining = Math.max(0, Math.round((remaining - kept) * 100) / 100);
      if (kept > 0.005) {
        next.push({ ...split, amount: kept });
      }
    }
    this.methodSplits.set(next);
    if (!this.fullyCoveredByBalance()) {
      this.ensureMethodRow();
    }
  }

  protected maxSplitAmount(key: number): number {
    if (this.advanceMode()) return 1000000000;
    const othersTotal = this.methodSplits()
      .filter((split) => split.key !== key && split.amount > 0)
      .reduce((sum, split) => sum + split.amount, 0);
    const usedBalance = this.useBalance() ? this.balanceAmount() : 0;
    return Math.max(0, Math.round((this.fullAmount() - usedBalance - othersTotal) * 100) / 100);
  }

  protected onAmountFocus(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    if (!input) return;
    setTimeout(() => input.setSelectionRange(0, 0), 0);
  }

  protected splitExceedsMax(split: MethodSplitDraft): boolean {
    if (this.advanceMode()) return false;
    return split.amount > this.maxSplitAmount(split.key) + 0.005;
  }

  protected addMethodSplit(): void {
    if (!this.canAddMethodSplit()) return;
    const key = this.nextKey();
    this.nextKey.set(key + 1);
    this.methodSplits.update((splits) => [
      ...splits,
      { key, paymentMethodId: null, amount: 0, reference: '', file: null },
    ]);
  }

  protected removeMethodSplit(key: number): void {
    this.methodSplits.update((splits) => splits.filter((split) => split.key !== key));
    this.ensureMethodRow();
  }

  protected updateSplitField(
    key: number,
    patch: Partial<Pick<MethodSplitDraft, 'paymentMethodId' | 'amount' | 'reference'>>,
  ): void {
    const normalized =
      patch.amount !== undefined ? { ...patch, amount: Math.max(patch.amount, 0) } : patch;
    this.methodSplits.update((splits) =>
      splits.map((split) => (split.key === key ? { ...split, ...normalized } : split)),
    );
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
    this.submitted.emit({
      amount: Math.round(this.totalPayment() * 100) / 100,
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

  private ensureMethodRow(): void {
    if (this.fullyCoveredByBalance() || this.methodSplits().length > 0) return;
    const key = this.nextKey();
    this.nextKey.set(key + 1);
    this.methodSplits.set([{ key, paymentMethodId: null, amount: 0, reference: '', file: null }]);
  }

  private clampSplitsToRemaining(): void {
    if (this.advanceMode()) return;
    const usedBalance = this.useBalance() ? this.balanceAmount() : 0;
    let remaining = Math.max(0, Math.round((this.fullAmount() - usedBalance) * 100) / 100);
    this.methodSplits.update((splits) =>
      splits.map((split) => {
        const amount = Math.min(Math.max(split.amount, 0), remaining);
        remaining = Math.max(0, Math.round((remaining - amount) * 100) / 100);
        return { ...split, amount };
      }),
    );
  }

  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
