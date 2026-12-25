import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it, beforeEach, vi } from 'vite-plus/test';
import { PaymentSplitDialogComponent } from '@features/payments/components/payment-split-dialog/payment-split-dialog.component';

const METHODS = [{ id: 'm1', code: 'CASH', name: 'Efectivo', description: '', active: true }];

describe('PaymentSplitDialogComponent', () => {
  let fixture: ComponentFixture<PaymentSplitDialogComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [PaymentSplitDialogComponent] });
    fixture = TestBed.createComponent(PaymentSplitDialogComponent);
    fixture.componentRef.setInput('visible', true);
    fixture.componentRef.setInput('fullAmount', 2000);
    fixture.componentRef.setInput('availableBalance', 1000);
    fixture.componentRef.setInput('paymentMethods', METHODS);
    fixture.detectChanges();
  });

  it('starts as a normal payment without saldo a favor applied', () => {
    const component = fixture.componentInstance as unknown as {
      useBalance: () => boolean;
      balanceAmount: () => number;
      methodSplits: () => Array<{ amount: number; paymentMethodId: string | null }>;
    };
    expect(component.useBalance()).toBe(false);
    expect(component.balanceAmount()).toBe(0);
    expect(component.methodSplits()[0].amount).toBe(0);
    expect(component.methodSplits()[0].paymentMethodId).toBeNull();
  });

  it('requires a reference or proof on every method split', () => {
    const component = fixture.componentInstance as unknown as {
      updateSplitField: (
        key: number,
        patch: { amount?: number; reference?: string; paymentMethodId?: string | null },
      ) => void;
      missingRequirements: () => string[];
      valid: () => boolean;
    };
    component.updateSplitField(1, { paymentMethodId: 'm1', amount: 2000, reference: '' });
    expect(component.valid()).toBe(false);
    expect(component.missingRequirements()).toContain(
      'Indica una referencia o adjunta el comprobante en cada forma de pago',
    );

    component.updateSplitField(1, { reference: 'REF-1' });
    expect(component.valid()).toBe(true);
  });

  it('emits splits with balance, methods and voucher indexing', () => {
    const component = fixture.componentInstance as unknown as {
      onUseBalanceChange: (active: boolean) => void;
      updateSplitField: (
        key: number,
        patch: { amount?: number; reference?: string; paymentMethodId?: string | null },
      ) => void;
      onFileSelect: (key: number, event: { files: File[] }) => void;
      onSubmit: () => void;
    };
    const emitted = vi.fn();
    fixture.componentInstance.submitted.subscribe(emitted);
    fixture.componentRef.setInput('fullAmount', 2000);
    component.onUseBalanceChange(true);
    component.updateSplitField(1, { paymentMethodId: 'm1', amount: 1000, reference: 'REF-1' });
    const file = new File(['proof'], 'proof.pdf', { type: 'application/pdf' });
    component.onFileSelect(1, { files: [file] });
    component.onSubmit();

    expect(emitted).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 2000,
        useBalance: true,
        balanceAmount: 1000,
        files: [file],
        paymentSplits: [
          { paymentMethodId: null, amount: 1000 },
          expect.objectContaining({
            paymentMethodId: 'm1',
            amount: 1000,
            referenceNumber: 'REF-1',
            voucherIndex: 0,
          }),
        ],
      }),
    );
  });

  it('allows partial payments without requiring the full debt amount', () => {
    const component = fixture.componentInstance as unknown as {
      updateSplitField: (
        key: number,
        patch: { amount?: number; reference?: string; paymentMethodId?: string | null },
      ) => void;
      missingRequirements: () => string[];
      valid: () => boolean;
      totalPayment: () => number;
    };
    component.updateSplitField(1, {
      amount: 500,
      paymentMethodId: 'm1',
      reference: 'REF-1',
    });
    expect(component.totalPayment()).toBe(500);
    expect(component.missingRequirements()).toEqual([]);
    expect(component.valid()).toBe(true);
  });

  it('removes added payment methods when saldo a favor covers the whole payment', () => {
    const component = fixture.componentInstance as unknown as {
      onUseBalanceChange: (active: boolean) => void;
      methodSplits: () => Array<{ amount: number; paymentMethodId: string | null }>;
      fullyCoveredByBalance: () => boolean;
      valid: () => boolean;
    };
    fixture.componentRef.setInput('fullAmount', 1000);
    fixture.componentRef.setInput('availableBalance', 1000);
    fixture.detectChanges();
    component.onUseBalanceChange(true);
    expect(component.fullyCoveredByBalance()).toBe(true);
    expect(component.methodSplits()).toEqual([]);
    expect(component.valid()).toBe(true);
  });

  it('keeps over-limit amounts and blocks submission instead of auto-correcting', () => {
    const component = fixture.componentInstance as unknown as {
      addMethodSplit: () => void;
      updateSplitField: (
        key: number,
        patch: { amount?: number; reference?: string; paymentMethodId?: string | null },
      ) => void;
      methodSplits: () => Array<{
        key: number;
        amount: number;
        paymentMethodId: string | null;
        reference: string;
      }>;
      maxSplitAmount: (key: number) => number;
      splitExceedsMax: (split: { key: number; amount: number }) => boolean;
      missingRequirements: () => string[];
      valid: () => boolean;
    };
    fixture.componentRef.setInput('fullAmount', 120);
    fixture.componentRef.setInput('availableBalance', 0);
    fixture.detectChanges();
    component.updateSplitField(1, {
      amount: 100,
      paymentMethodId: 'm1',
      reference: 'REF-1',
    });
    component.addMethodSplit();
    expect(component.maxSplitAmount(2)).toBe(20);
    component.updateSplitField(2, {
      amount: 50,
      paymentMethodId: 'm1',
      reference: 'REF-2',
    });
    const secondSplit = component.methodSplits().find((split) => split.key === 2)!;
    expect(secondSplit.amount).toBe(50);
    expect(component.splitExceedsMax(secondSplit)).toBe(true);
    expect(component.valid()).toBe(false);
    expect(component.missingRequirements()).toContain(
      'El monto no puede superar el saldo pendiente',
    );
    component.updateSplitField(1, { amount: 130, reference: 'REF-1' });
    expect(component.methodSplits().find((split) => split.key === 1)?.amount).toBe(130);
  });

  it('keeps independent rows after clearing and recreating payment methods', () => {
    const component = fixture.componentInstance as unknown as {
      onUseBalanceChange: (active: boolean) => void;
      addMethodSplit: () => void;
      updateSplitField: (
        key: number,
        patch: { amount?: number; reference?: string; paymentMethodId?: string | null },
      ) => void;
      methodSplits: () => Array<{ key: number; amount: number; reference: string }>;
    };
    fixture.componentRef.setInput('fullAmount', 60);
    fixture.componentRef.setInput('availableBalance', 60);
    fixture.detectChanges();
    component.onUseBalanceChange(true);
    component.onUseBalanceChange(false);
    const firstKey = component.methodSplits()[0].key;
    component.updateSplitField(firstKey, { amount: 20, reference: 'REF-1' });
    component.addMethodSplit();
    const keys = component.methodSplits().map((split) => split.key);
    expect(new Set(keys).size).toBe(keys.length);
    component.updateSplitField(keys[1], { amount: 10, reference: 'REF-2' });
    component.updateSplitField(keys[0], { amount: 30, reference: 'REF-1' });
    expect(component.methodSplits()[0].amount).toBe(30);
    expect(component.methodSplits()[1].amount).toBe(10);
  });

  it('reduces and removes method lines when saldo a favor is applied', () => {
    const component = fixture.componentInstance as unknown as {
      onUseBalanceChange: (active: boolean) => void;
      addMethodSplit: () => void;
      updateSplitField: (
        key: number,
        patch: { amount?: number; reference?: string; paymentMethodId?: string | null },
      ) => void;
      methodSplits: () => Array<{ key: number; amount: number }>;
      totalPayment: () => number;
    };
    fixture.componentRef.setInput('fullAmount', 2000);
    fixture.componentRef.setInput('availableBalance', 1500);
    fixture.detectChanges();
    component.updateSplitField(1, { paymentMethodId: 'm1', amount: 1200, reference: 'REF-1' });
    component.addMethodSplit();
    component.updateSplitField(2, { paymentMethodId: 'm1', amount: 800, reference: 'REF-2' });
    component.onUseBalanceChange(true);
    expect(component.totalPayment()).toBe(2000);
    expect(component.methodSplits().map((split) => split.amount)).toEqual([500]);
  });
});
