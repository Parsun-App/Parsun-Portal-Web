import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it, beforeEach, vi } from 'vite-plus/test';
import { QuoteDetailDialogComponent } from '@features/quotes/components/quote-detail-dialog/quote-detail-dialog.component';

describe('QuoteDetailDialogComponent', () => {
  let fixture: ComponentFixture<QuoteDetailDialogComponent>;
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [QuoteDetailDialogComponent] });
    fixture = TestBed.createComponent(QuoteDetailDialogComponent);
    fixture.detectChanges();
  });
  it('creates the dialog', () => expect(fixture.componentInstance).toBeTruthy());
  it('identifies drafts as editable', () =>
    expect(fixture.componentInstance.isDraft('DRAFT')).toBe(true));
  it('maps customer drafts to the warn severity', () =>
    expect(fixture.componentInstance.statusSeverity('CUSTOMER_DRAFT')).toBe('warn'));

  it('emits the quote id when requesting the PDF report', () => {
    const handler = vi.fn();
    fixture.componentInstance.pdfRequested.subscribe(handler);
    fixture.componentRef.setInput('detail', {
      id: 'q1',
      quoteNumber: 'COT-0001',
      customerId: 'c1',
      customerName: 'Cliente',
      customerRif: 'J-1',
      createdBy: 'u1',
      createdByName: 'Usuario',
      status: 'CUSTOMER_DRAFT',
      expiryDate: '2027-01-01',
      notes: null,
      subtotal: 100,
      orderId: null,
      orderNumber: null,
      invoiceId: null,
      invoiceNumber: null,
      cancelledAt: null,
      cancelledReason: null,
      createdAt: '2026-12-16',
      updatedAt: '2026-12-16',
      lines: [],
    });
    fixture.componentInstance.visible.set(true);
    fixture.detectChanges();
    const button = Array.from(document.body.querySelectorAll<HTMLButtonElement>('button')).find(
      (item) => item.textContent?.includes('Ver reporte de presupuesto'),
    );
    button?.click();
    expect(handler).toHaveBeenCalledWith('q1');
  });
});
