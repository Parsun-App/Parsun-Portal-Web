import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, model, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PortalProduct } from '@features/products/models';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputNumberModule } from 'primeng/inputnumber';
import { TextareaModule } from 'primeng/textarea';
import { TooltipModule } from 'primeng/tooltip';
import { buildApiFileUrl } from '@shared/utils/api-file-url';
import type { PortalCreditStatus } from '@features/orders/services/api/orders-api.service';
import type { PaymentSplitSubmission } from '@features/payments/components/payment-split-dialog/payment-split-dialog.component';

export interface OrderFormLine {
  product: PortalProduct | null;
  quantity: number;
  unitPrice: number;
}
export interface QuantityChange {
  lineIndex: number;
  quantity: number;
}

@Component({
  selector: 'app-order-form-dialog',
  standalone: true,
  imports: [
    ButtonModule,
    CurrencyPipe,
    DialogModule,
    FormsModule,
    InputNumberModule,
    TextareaModule,
    TooltipModule,
  ],
  templateUrl: './order-form-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderFormDialogComponent {
  readonly visible = model(false);
  readonly notes = model('');
  readonly editing = input(false);
  readonly entityLabel = input('pedido');
  readonly creating = input(false);
  readonly lines = input.required<OrderFormLine[]>();
  readonly total = input.required<number>();
  readonly valid = input(false);
  readonly credit = input<PortalCreditStatus | null>(null);
  readonly creditWarningOnly = input(false);
  readonly existingPaymentAmount = input(0);
  readonly attachedPayment = input<PaymentSplitSubmission | null>(null);
  readonly lineAdded = output<void>();
  readonly lineRemoved = output<number>();
  readonly productChangeRequested = output<number>();
  readonly quantityChanged = output<QuantityChange>();
  readonly submitted = output<void>();
  readonly attachPaymentRequested = output<void>();
  readonly clearPaymentRequested = output<void>();

  readonly shortfall = computed(() => {
    const credit = this.credit();
    if (!credit) return 0;
    return Math.max(0, this.total() - credit.availableCredit);
  });

  readonly attachedTotal = computed(
    () => this.existingPaymentAmount() + (this.attachedPayment()?.amount ?? 0),
  );

  readonly missingPayment = computed(() => Math.max(0, this.shortfall() - this.attachedTotal()));

  readonly paymentCovered = computed(() => this.missingPayment() <= 0.005);

  readonly saveBlockedMessage = computed(() => {
    const lines = this.lines();
    if (lines.length === 0) return 'Agrega al menos un producto para guardar';
    if (lines.some((line) => line.product === null))
      return 'Selecciona un producto en todas las líneas';
    if (lines.some((line) => this.isQuantityInvalid(line))) {
      return 'Revisa las cantidades: deben ser mayores a 0 y no superar el stock disponible';
    }
    return '';
  });

  buildPhotoUrl(photo: string | null): string | null {
    return buildApiFileUrl(photo);
  }

  isQuantityInvalid(line: OrderFormLine): boolean {
    if (!line.product) return false;
    return line.quantity <= 0 || line.quantity > line.product.availableStock;
  }
}
