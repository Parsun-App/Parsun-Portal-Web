import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { of, Subject } from 'rxjs';
import { LoadingOverlayService } from '@core/loading/loading-overlay.service';
import { ProductsApiService } from '@features/products/services/api/products-api.service';
import { PortalProduct } from '@features/products/models';
import { ProductSelectorDialogComponent } from '@features/products/components/product-selector-dialog/product-selector-dialog.component';

const PRODUCTS: PortalProduct[] = [
  {
    id: 'p1',
    code: 'PROD-001',
    name: 'Mesa Roble',
    description: 'Mesa de roble',
    categoryId: 'c1',
    categoryName: 'Muebles',
    active: true,
    photo: null,
    price: 500,
    availableStock: 12,
  },
  {
    id: 'p2',
    code: 'PROD-002',
    name: 'Silla Oficina',
    description: 'Silla ergonómica',
    categoryId: 'c2',
    categoryName: 'Oficina',
    active: true,
    photo: null,
    price: 120,
    availableStock: 0,
  },
  {
    id: 'p3',
    code: 'PROD-003',
    name: 'Escritorio',
    description: 'Escritorio',
    categoryId: 'c1',
    categoryName: 'Muebles',
    active: true,
    photo: null,
    price: 300,
    availableStock: 5,
  },
];

function paged(content: PortalProduct[]) {
  return {
    content,
    totalElements: content.length,
    totalPages: 1,
    size: 10,
    number: 0,
    first: true,
    last: true,
    empty: content.length === 0,
  };
}

describe('ProductSelectorDialogComponent', () => {
  let fixture: ComponentFixture<ProductSelectorDialogComponent>;
  let component: ProductSelectorDialogComponent;
  let productsApiMock: { list: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    localStorage.clear();
    productsApiMock = { list: vi.fn(() => of(paged(PRODUCTS))) };
    TestBed.configureTestingModule({
      imports: [ProductSelectorDialogComponent],
      providers: [{ provide: ProductsApiService, useValue: productsApiMock }],
    });
    fixture = TestBed.createComponent(ProductSelectorDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('loads products and categories when the dialog opens', () => {
    component.onShow();

    expect(productsApiMock.list).toHaveBeenCalledWith(undefined, undefined, 0, 100);
    expect(productsApiMock.list).toHaveBeenCalledWith(undefined, undefined, 0, 10);
    expect(component.products()).toEqual(PRODUCTS);
    expect(component.categoryOptions().map((option) => option.label)).toEqual([
      'Todos los departamentos',
      'Muebles',
      'Oficina',
    ]);
  });

  it('only opens the dialog after products and categories finish loading', () => {
    const categories$ = new Subject<ReturnType<typeof paged>>();
    const products$ = new Subject<ReturnType<typeof paged>>();
    productsApiMock.list.mockReturnValueOnce(categories$).mockReturnValueOnce(products$);
    const overlay = TestBed.inject(LoadingOverlayService);
    fixture.componentRef.setInput('visible', true);
    fixture.detectChanges();

    expect(component.dialogVisible()).toBe(false);
    expect(overlay.loading()).toBe(true);

    categories$.next(paged(PRODUCTS));
    categories$.complete();
    expect(component.dialogVisible()).toBe(false);
    expect(overlay.loading()).toBe(true);

    products$.next(paged(PRODUCTS));
    products$.complete();
    expect(component.dialogVisible()).toBe(true);
    expect(overlay.loading()).toBe(false);
  });

  it('searches and filters by category through the API', () => {
    component.onShow();
    component.onSearch('mesa');
    expect(productsApiMock.list).toHaveBeenLastCalledWith('mesa', undefined, 0, 10);

    component.onCategoryChange('c1');
    expect(productsApiMock.list).toHaveBeenLastCalledWith('mesa', 'c1', 0, 10);
  });

  it('excludes products already used in other lines', () => {
    component.onShow();
    fixture.componentRef.setInput('excludedProductIds', ['p1']);
    fixture.detectChanges();
    expect(component.visibleProducts().map((product) => product.id)).toEqual(['p2', 'p3']);
  });

  it('selects several products and toggles them individually', () => {
    component.onShow();
    component.selectProduct(PRODUCTS[1]);
    expect(component.selections()).toHaveLength(0);

    component.selectProduct(PRODUCTS[0]);
    component.selectProduct(PRODUCTS[2]);
    expect(component.selections().map((selection) => selection.product.id)).toEqual(['p1', 'p3']);

    component.selectProduct(PRODUCTS[2]);
    expect(component.selections().map((selection) => selection.product.id)).toEqual(['p1']);
  });

  it('clamps the typed quantity to the available stock range', () => {
    component.onShow();
    component.selectProduct(PRODUCTS[0]);
    expect(component.canConfirm()).toBe(true);

    component.updateSelectionQuantity('p1', 200);
    expect(component.selections()[0].quantity).toBe(12);
    expect(component.canConfirm()).toBe(true);

    component.updateSelectionQuantity('p1', 0);
    expect(component.selections()[0].quantity).toBe(1);

    component.updateSelectionQuantity('p1', null);
    expect(component.selections()[0].quantity).toBe(1);

    component.updateSelectionQuantity('p1', 4);
    expect(component.selections()[0].quantity).toBe(4);
  });

  it('renders a numeric input for each selected product quantity', () => {
    component.onShow();
    component.selectProduct(PRODUCTS[0]);
    component.dialogVisible.set(true);
    fixture.detectChanges();

    const input = document.body.querySelector<HTMLInputElement>(
      'input[aria-label="Cantidad de Mesa Roble"]',
    );
    expect(input).not.toBeNull();
    expect(input?.type).toBe('number');
    expect(input?.max).toBe('12');
  });

  it('clamps the typed DOM value to the available stock', () => {
    component.onShow();
    component.selectProduct(PRODUCTS[0]);
    component.dialogVisible.set(true);
    fixture.detectChanges();

    const input = document.body.querySelector<HTMLInputElement>(
      'input[aria-label="Cantidad de Mesa Roble"]',
    );
    expect(input).not.toBeNull();
    input!.value = '200';
    input!.dispatchEvent(new Event('input'));

    expect(component.selections()[0].quantity).toBe(12);
    expect(input!.value).toBe('12');
  });

  it('removes selected products before confirming', () => {
    component.onShow();
    component.selectProduct(PRODUCTS[0]);
    component.selectProduct(PRODUCTS[2]);
    component.removeSelection('p1');
    expect(component.selections().map((selection) => selection.product.id)).toEqual(['p3']);
  });

  it('emits all selected products and quantities on confirm', () => {
    const listener = vi.fn();
    component.selectionConfirmed.subscribe(listener);
    component.onShow();
    component.selectProduct(PRODUCTS[0]);
    component.selectProduct(PRODUCTS[2]);
    component.updateSelectionQuantity('p1', 3);
    component.updateSelectionQuantity('p3', 2);

    component.confirm();

    expect(listener).toHaveBeenCalledWith([
      { product: PRODUCTS[0], quantity: 3 },
      { product: PRODUCTS[2], quantity: 2 },
    ]);
    expect(component.visible()).toBe(false);
  });

  it('keeps selected search and category filters when the dialog reopens', () => {
    component.onShow();
    component.onSearch('mesa');
    component.onCategoryChange('c1');
    productsApiMock.list.mockClear();

    component.onShow();

    expect(component.searchTerm()).toBe('mesa');
    expect(component.selectedCategory()).toBe('c1');
    expect(productsApiMock.list).toHaveBeenCalledWith('mesa', 'c1', 0, 10);
  });
});
