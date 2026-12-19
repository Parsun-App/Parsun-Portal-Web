import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it, beforeEach, vi } from 'vite-plus/test';
import { OrderDetailDialogComponent } from '@features/orders/components/order-detail-dialog/order-detail-dialog.component';

describe('OrderDetailDialogComponent', () => {
  let fixture: ComponentFixture<OrderDetailDialogComponent>;
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [OrderDetailDialogComponent] });
    fixture = TestBed.createComponent(OrderDetailDialogComponent);
    fixture.detectChanges();
  });
  it('creates the dialog', () => expect(fixture.componentInstance).toBeTruthy());
  it('identifies customer drafts as editable', () =>
    expect(fixture.componentInstance.isDraft('CUSTOMER_DRAFT')).toBe(true));
  it('maps customer drafts to the warn severity', () =>
    expect(fixture.componentInstance.statusSeverity('CUSTOMER_DRAFT')).toBe('warn'));

  it('emits the order id when requesting the PDF report', () => {
    const handler = vi.fn();
    fixture.componentInstance.pdfRequested.subscribe(handler);
    fixture.componentRef.setInput('detail', {
      id: 'o1',
      orderNumber: 'ORD-0001',
      customerId: 'c1',
      customerName: 'Cliente',
      customerRif: 'J-1',
      status: 'CONFIRMED',
      notes: null,
      subtotal: 100,
      invoiceId: null,
      invoiceNumber: null,
      createdAt: '2026-12-16',
      lines: [],
    });
    fixture.componentInstance.visible.set(true);
    fixture.detectChanges();
    const button = Array.from(document.body.querySelectorAll<HTMLButtonElement>('button')).find(
      (item) => item.textContent?.includes('Ver reporte de pedido'),
    );
    button?.click();
    expect(handler).toHaveBeenCalledWith('o1');
  });
});
