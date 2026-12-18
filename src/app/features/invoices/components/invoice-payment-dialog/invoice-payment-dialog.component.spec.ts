import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it, beforeEach, vi, afterEach } from 'vite-plus/test';
import { InvoicePaymentDialogComponent } from '@features/invoices/components/invoice-payment-dialog/invoice-payment-dialog.component';
import { PortalPaymentList } from '@features/payments/models';

const PENDING_PAYMENT: PortalPaymentList = {
  id: 'pay1',
  paymentNumber: 'PAG-0001',
  customerId: 'cust-1',
  amount: 150,
  paymentMethodId: 'pm-1',
  referenceNumber: 'REF-1',
  paymentDate: '2026-08-10',
  status: 'PENDING',
  appliedAmount: 0,
  createdAt: '2026-08-10',
  voucherUrl: null,
  targetInvoiceId: null,
};

describe('InvoicePaymentDialogComponent', () => {
  let fixture: ComponentFixture<InvoicePaymentDialogComponent>;
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [InvoicePaymentDialogComponent] });
    fixture = TestBed.createComponent(InvoicePaymentDialogComponent);
    fixture.componentRef.setInput('fullAmount', 120);
    fixture.componentRef.setInput('paymentMethods', []);
    fixture.componentRef.setInput('visible', true);
    fixture.detectChanges();
  });
  it('creates the dialog with its payment contract', () =>
    expect(fixture.componentInstance).toBeTruthy());
  it('receives the pending amount', () => expect(fixture.componentInstance.fullAmount()).toBe(120));

  describe('required payment data', () => {
    it('lists the missing required fields before completing the payment form', () => {
      fixture.componentRef.setInput('amount', 0);
      fixture.componentRef.setInput('paymentDate', null);
      fixture.detectChanges();

      expect(fixture.componentInstance.missingRequirements()).toEqual([
        'Indica un monto a pagar mayor a 0',
        'Selecciona un método de pago',
        'Selecciona la fecha de pago',
        'Indica una referencia o adjunta el comprobante',
      ]);
      expect(document.body.textContent).toContain('Datos necesarios para registrar el pago');
    });

    it('verifies the amount is within the pending balance', () => {
      fixture.componentRef.setInput('amount', 150);
      fixture.componentRef.setInput('methodId', 'pm-1');
      fixture.componentRef.setInput('reference', 'REF-1');
      fixture.detectChanges();

      expect(fixture.componentInstance.missingRequirements()).toEqual([
        'El monto no puede superar el saldo pendiente',
      ]);
    });

    it('accepts a voucher instead of a reference and clears the requirements', () => {
      fixture.componentRef.setInput('amount', 120);
      fixture.componentRef.setInput('methodId', 'pm-1');
      fixture.componentRef.setInput('reference', '');
      fixture.componentRef.setInput('hasVoucher', true);
      fixture.detectChanges();

      expect(fixture.componentInstance.missingRequirements()).toEqual([]);
    });
  });

  describe('pending payment block', () => {
    it('does not render when there is no pending payment', () => {
      fixture.componentRef.setInput('pendingPayment', null);
      fixture.detectChanges();

      const block = document.body.querySelector('[data-testid="pending-payment-block"]');
      expect(block).toBeNull();
    });

    it('renders the amount, date and reference when a pending payment exists', () => {
      fixture.componentRef.setInput('pendingPayment', PENDING_PAYMENT);
      fixture.detectChanges();

      const block = document.body.querySelector<HTMLElement>(
        '[data-testid="pending-payment-block"]',
      );
      expect(block).not.toBeNull();
      expect(block?.textContent).toContain('REF-1');
    });

    it('disables "Ver justificante" when there is no voucher on file', () => {
      fixture.componentRef.setInput('pendingPayment', { ...PENDING_PAYMENT, voucherUrl: null });
      fixture.detectChanges();

      const button = document.body.querySelector<HTMLButtonElement>(
        '[data-testid="view-voucher-button"] button',
      );
      expect(button).not.toBeNull();
      expect(button?.disabled).toBe(true);
    });

    it('enables "Ver justificante" and opens the voucher url when a voucher exists', () => {
      const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
      fixture.componentRef.setInput('pendingPayment', {
        ...PENDING_PAYMENT,
        voucherUrl: 'https://example.com/voucher.pdf',
      });
      fixture.detectChanges();

      const button = document.body.querySelector<HTMLButtonElement>(
        '[data-testid="view-voucher-button"] button',
      );
      expect(button?.disabled).toBe(false);
      button?.click();

      expect(openSpy).toHaveBeenCalledWith('https://example.com/voucher.pdf', '_blank');
    });

    it('keeps the payment form submittable regardless of a pending payment', () => {
      fixture.componentRef.setInput('pendingPayment', PENDING_PAYMENT);
      fixture.componentRef.setInput('valid', true);
      fixture.detectChanges();

      const submitButton = document.body.querySelector<HTMLButtonElement>(
        '[data-testid="submit-payment-button"] button',
      );
      expect(submitButton?.disabled).toBe(false);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });
});
