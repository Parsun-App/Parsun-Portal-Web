import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { CancelReasonDialogComponent } from './cancel-reason-dialog.component';

describe('CancelReasonDialogComponent', () => {
  let fixture: ComponentFixture<CancelReasonDialogComponent>;
  let component: CancelReasonDialogComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [CancelReasonDialogComponent] });
    fixture = TestBed.createComponent(CancelReasonDialogComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('visible', true);
    fixture.detectChanges();
  });

  it('requires a non-empty cancellation reason', () => {
    expect(component.valid()).toBe(false);
    component.reason.set('   ');
    expect(component.valid()).toBe(false);
    component.reason.set('Cliente desistió');
    expect(component.valid()).toBe(true);
  });

  it('emits the trimmed reason and closes the dialog on submit', () => {
    const handler = vi.fn();
    component.confirmed.subscribe(handler);
    component.reason.set('  Cliente desistió  ');
    component.submit();

    expect(handler).toHaveBeenCalledWith('Cliente desistió');
    expect(component.visible()).toBe(false);
  });

  it('keeps the confirm button disabled until a reason is provided', () => {
    fixture.detectChanges();
    let button = Array.from(document.body.querySelectorAll<HTMLButtonElement>('button')).find(
      (item) => item.textContent?.includes('Sí, cancelar'),
    );
    expect(button?.disabled).toBe(true);

    component.reason.set('Cambio de proveedor');
    fixture.detectChanges();
    button = Array.from(document.body.querySelectorAll<HTMLButtonElement>('button')).find((item) =>
      item.textContent?.includes('Sí, cancelar'),
    );
    expect(button?.disabled).toBe(false);
  });
});
