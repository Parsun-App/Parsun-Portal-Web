import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it, beforeEach, vi } from 'vite-plus/test';
import { InvoiceDetailDialogComponent } from '@features/invoices/components/invoice-detail-dialog/invoice-detail-dialog.component';

describe('InvoiceDetailDialogComponent', () => {
  let fixture: ComponentFixture<InvoiceDetailDialogComponent>;
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [InvoiceDetailDialogComponent] });
    fixture = TestBed.createComponent(InvoiceDetailDialogComponent);
    fixture.detectChanges();
  });
  it('creates the dialog', () => expect(fixture.componentInstance).toBeTruthy());
  it('maps paid invoices to success severity', () =>
    expect(fixture.componentInstance.statusSeverity('PAID')).toBe('success'));

  it('emits the invoice id when requesting the PDF report', () => {
    const handler = vi.fn();
    fixture.componentInstance.pdfRequested.subscribe(handler);
    fixture.componentRef.setInput('detail', {
      id: 'i1',
      invoiceNumber: 'FAC-0001',
      customerId: 'c1',
      customerName: 'Cliente',
      customerRif: 'J-1',
      status: 'PENDING_PAYMENT',
      paymentType: 'CREDIT',
      notes: null,
      subtotal: 100,
      createdAt: '2026-12-16',
      lines: [],
    });
    fixture.componentInstance.visible.set(true);
    fixture.detectChanges();
    const button = Array.from(document.body.querySelectorAll<HTMLButtonElement>('button')).find(
      (item) => item.textContent?.includes('Ver reporte de factura'),
    );
    button?.click();
    expect(handler).toHaveBeenCalledWith('i1');
  });
});
