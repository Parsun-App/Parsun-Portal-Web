import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it, beforeEach, vi } from 'vite-plus/test';
import { OrderFormDialogComponent } from '@features/orders/components/order-form-dialog/order-form-dialog.component';

describe('OrderFormDialogComponent', () => {
  let fixture: ComponentFixture<OrderFormDialogComponent>;
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [OrderFormDialogComponent] });
    fixture = TestBed.createComponent(OrderFormDialogComponent);
    fixture.componentRef.setInput('lines', [{ product: null, quantity: 1, unitPrice: 0 }]);
    fixture.componentRef.setInput('total', 0);
    fixture.detectChanges();
  });
  it('creates the form dialog', () => expect(fixture.componentInstance).toBeTruthy());
  it('emits line additions', () => {
    const listener = vi.fn();
    fixture.componentInstance.lineAdded.subscribe(listener);
    fixture.componentInstance.lineAdded.emit();
    expect(listener).toHaveBeenCalledOnce();
  });

  it('flags quantities outside the available stock range', () => {
    const product = {
      id: 'p1',
      code: 'P-1',
      name: 'Producto',
      description: '',
      categoryId: 'c1',
      categoryName: 'Departamento',
      active: true,
      photo: null,
      price: 10,
      availableStock: 5,
    };
    expect(
      fixture.componentInstance.isQuantityInvalid({ product, quantity: 6, unitPrice: 10 }),
    ).toBe(true);
    expect(
      fixture.componentInstance.isQuantityInvalid({ product, quantity: 0, unitPrice: 10 }),
    ).toBe(true);
    expect(
      fixture.componentInstance.isQuantityInvalid({ product, quantity: 5, unitPrice: 10 }),
    ).toBe(false);
  });

  it('renders the unit price as plain text instead of an editable input', () => {
    fixture.componentRef.setInput('visible', true);
    fixture.detectChanges();
    expect(document.body.querySelector('.portal-form-dialog input[readonly]')).toBeNull();
    expect(document.body.textContent).toContain('Fijado por productos');
  });
});
