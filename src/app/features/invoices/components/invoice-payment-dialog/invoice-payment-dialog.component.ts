import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, model, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PaymentMethod } from '@features/payments/services/api/payments-api.service';
import { PortalPaymentList } from '@features/payments/models';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { DialogModule } from 'primeng/dialog';
import { FileUploadModule } from 'primeng/fileupload';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { calculateAppliedBalance } from '@features/payments/utils/balance';

@Component({
  selector: 'app-invoice-payment-dialog',
  standalone: true,
  imports: [
    ButtonModule,
    CurrencyPipe,
    DatePickerModule,
    DatePipe,
    DialogModule,
    FileUploadModule,
    FormsModule,
    InputNumberModule,
    InputTextModule,
    SelectModule,
    ToggleSwitchModule,
  ],
  templateUrl: './invoice-payment-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvoicePaymentDialogComponent {
  readonly visible = model(false);
  readonly amount = model(0);
  readonly methodId = model<string | null>(null);
  readonly paymentDate = model<Date | null>(new Date());
  readonly reference = model('');
  readonly useBalance = model(false);
  readonly fullAmount = input.required<number>();
  readonly availableBalance = input(0);
  readonly paymentMethods = input.required<PaymentMethod[]>();
  readonly processing = input(false);
  readonly debtPayment = input(false);
  readonly valid = input(false);
  readonly hasVoucher = input(false);
  readonly pendingPayment = input<PortalPaymentList | null>(null);
  readonly fileSelected = output<{ files: File[] }>();
  readonly submitted = output<void>();

  readonly appliedBalance = computed(() =>
    calculateAppliedBalance(this.amount(), this.availableBalance(), this.useBalance()),
  );

  readonly remainingAmount = computed(() => Math.max(0, this.amount() - this.appliedBalance()));

  readonly needsCashDetails = computed(() => this.amount() <= 0 || this.remainingAmount() > 0);

  readonly missingRequirements = computed<string[]>(() => {
    const missing: string[] = [];
    const amount = this.amount();
    if (!Number.isFinite(amount) || amount <= 0) {
      missing.push('Indica un monto a pagar mayor a 0');
    } else if (amount > this.fullAmount()) {
      missing.push('El monto no puede superar el saldo pendiente');
    }
    if (this.needsCashDetails() && !this.methodId()) {
      missing.push('Selecciona un método de pago');
    }
    if (!this.paymentDate()) {
      missing.push('Selecciona la fecha de pago');
    }
    if (this.needsCashDetails() && !this.reference().trim() && !this.hasVoucher()) {
      missing.push('Indica una referencia o adjunta el comprobante');
    }
    return missing;
  });

  readonly pendingPaymentMethodName = computed(() => {
    const pending = this.pendingPayment();
    if (!pending) return null;
    return this.paymentMethods().find((m) => m.id === pending.paymentMethodId)?.name ?? null;
  });

  onFileSelect(event: { files: File[] | FileList }): void {
    this.fileSelected.emit({ files: Array.from(event.files) });
  }

  openVoucher(): void {
    const url = this.pendingPayment()?.voucherUrl;
    if (url) {
      window.open(url, '_blank');
    }
  }
}
