import { CurrencyPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  untracked,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { PaginatorModule, PaginatorState } from 'primeng/paginator';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { LoadingOverlayService } from '@core/loading/loading-overlay.service';
import { ProductsApiService } from '@features/products/services/api/products-api.service';
import { PortalProduct } from '@features/products/models';
import { SearchFieldComponent } from '@shared/components/ui';
import { buildApiFileUrl } from '@shared/utils/api-file-url';

export interface ProductSelectorResult {
  product: PortalProduct;
  quantity: number;
}

export interface ProductSelectorCredit {
  creditLimit: number;
  balanceInFavor: number;
  currentDebt: number;
  pendingOrdersAmount: number;
  availableCredit: number;
}

interface StoredSelectorFilters {
  searchTerm: string;
  categoryId: string | null;
}

const SELECTOR_FILTERS_STORAGE_KEY = 'parsun-product-selector-filters';

function readStoredSelectorFilters(): StoredSelectorFilters {
  try {
    const raw = localStorage.getItem(SELECTOR_FILTERS_STORAGE_KEY);
    if (!raw) return { searchTerm: '', categoryId: null };
    const parsed = JSON.parse(raw) as Partial<StoredSelectorFilters>;
    return {
      searchTerm: typeof parsed.searchTerm === 'string' ? parsed.searchTerm : '',
      categoryId: typeof parsed.categoryId === 'string' ? parsed.categoryId : null,
    };
  } catch {
    return { searchTerm: '', categoryId: null };
  }
}

interface CategoryOption {
  label: string;
  value: string | null;
}

@Component({
  selector: 'app-product-selector-dialog',
  standalone: true,
  imports: [
    ButtonModule,
    CurrencyPipe,
    DialogModule,
    FormsModule,
    InputTextModule,
    PaginatorModule,
    SearchFieldComponent,
    SelectModule,
    TagModule,
  ],
  templateUrl: './product-selector-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductSelectorDialogComponent {
  private readonly productsApi = inject(ProductsApiService);
  private readonly loadingOverlay = inject(LoadingOverlayService);

  readonly visible = model(false);
  readonly dialogVisible = signal(false);
  readonly excludedProductIds = input<readonly string[]>([]);
  readonly credit = input<ProductSelectorCredit | null>(null);
  readonly selectionConfirmed = output<ProductSelectorResult[]>();

  readonly products = signal<PortalProduct[]>([]);
  readonly loading = signal(false);
  private readonly storedFilters = readStoredSelectorFilters();
  readonly searchTerm = signal(this.storedFilters.searchTerm);
  readonly selectedCategory = signal<string | null>(this.storedFilters.categoryId);
  readonly categoryOptions = signal<CategoryOption[]>([
    { label: 'Todos los departamentos', value: null },
  ]);
  readonly page = signal(0);
  readonly pageSize = 10;
  readonly totalElements = signal(0);
  readonly selections = signal<ProductSelectorResult[]>([]);

  private categoriesLoaded = false;
  private opening = false;

  constructor() {
    effect(() => {
      if (this.visible()) {
        untracked(() => this.onShow());
      } else {
        this.dialogVisible.set(false);
      }
    });
  }

  readonly visibleProducts = computed(() => {
    const excluded = new Set(this.excludedProductIds());
    return this.products().filter((product) => !excluded.has(product.id));
  });

  readonly selectionTotal = computed(() =>
    this.selections().reduce(
      (sum, selection) => sum + selection.quantity * selection.product.price,
      0,
    ),
  );

  readonly creditShortfall = computed(() => {
    const credit = this.credit();
    if (!credit) return 0;
    return Math.max(0, this.selectionTotal() - credit.availableCredit);
  });

  readonly exceedsCredit = computed(() => this.creditShortfall() > 0.005);

  readonly canConfirm = computed(
    () =>
      this.selections().every(
        (selection) =>
          selection.product.availableStock > 0 &&
          selection.quantity >= 1 &&
          selection.quantity <= selection.product.availableStock,
      ) && this.selections().length > 0,
  );

  onShow(): void {
    if (this.opening) return;
    this.opening = true;
    this.loadingOverlay.show();
    this.selections.set([]);
    this.page.set(0);

    const categories$ = this.categoriesLoaded
      ? of(null)
      : this.productsApi.list(undefined, undefined, 0, 100).pipe(
          tap((response) => this.applyCategories(response)),
          catchError(() => of(null)),
        );
    const products$ = this.productsApi
      .list(this.searchTerm() || undefined, this.selectedCategory() || undefined, 0, this.pageSize)
      .pipe(
        tap((response) => this.applyProducts(response)),
        catchError(() => {
          this.products.set([]);
          this.totalElements.set(0);
          return of(null);
        }),
      );

    forkJoin([categories$, products$]).subscribe(() => {
      this.loadingOverlay.hide();
      this.opening = false;
      if (this.visible()) {
        this.dialogVisible.set(true);
      }
    });
  }

  onDialogHidden(): void {
    this.visible.set(false);
  }

  onSearch(term: string): void {
    this.searchTerm.set(term);
    this.persistFilters();
    this.page.set(0);
    this.loadProducts();
  }

  onCategoryChange(categoryId: string | null): void {
    this.selectedCategory.set(categoryId);
    this.persistFilters();
    this.page.set(0);
    this.loadProducts();
  }

  onPageChange(event: PaginatorState): void {
    const first = event.first ?? 0;
    const rows = event.rows ?? this.pageSize;
    this.page.set(Math.floor(first / rows));
    this.loadProducts();
  }

  isSelected(productId: string): boolean {
    return this.selections().some((selection) => selection.product.id === productId);
  }

  selectProduct(product: PortalProduct): void {
    if (product.availableStock <= 0) return;
    if (this.isSelected(product.id)) {
      this.removeSelection(product.id);
      return;
    }
    this.selections.update((list) => [...list, { product, quantity: 1 }]);
  }

  updateSelectionQuantity(productId: string, value: number | null): void {
    const requested = value === null || Number.isNaN(Number(value)) ? 1 : Math.trunc(Number(value));
    this.selections.update((list) =>
      list.map((selection) => {
        if (selection.product.id !== productId) return selection;
        const max = Math.max(selection.product.availableStock, 1);
        return { ...selection, quantity: Math.min(Math.max(requested, 1), max) };
      }),
    );
  }

  onQuantityInput(productId: string, event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.value.trim() === '') return;
    this.updateSelectionQuantity(productId, Number(input.value));
    const quantity = this.selections().find((item) => item.product.id === productId)?.quantity ?? 1;
    if (input.value !== String(quantity)) {
      input.value = String(quantity);
    }
  }

  onQuantityBlur(productId: string, event: Event): void {
    const input = event.target as HTMLInputElement;
    const quantity = this.selections().find((item) => item.product.id === productId)?.quantity ?? 1;
    input.value = String(quantity);
  }

  incrementSelection(productId: string): void {
    this.selections.update((list) =>
      list.map((selection) =>
        selection.product.id === productId
          ? {
              ...selection,
              quantity: Math.min(selection.quantity + 1, selection.product.availableStock),
            }
          : selection,
      ),
    );
  }

  decrementSelection(productId: string): void {
    this.selections.update((list) =>
      list.map((selection) =>
        selection.product.id === productId
          ? { ...selection, quantity: Math.max(selection.quantity - 1, 1) }
          : selection,
      ),
    );
  }

  removeSelection(productId: string): void {
    this.selections.update((list) =>
      list.filter((selection) => selection.product.id !== productId),
    );
  }

  confirm(): void {
    if (!this.canConfirm()) return;
    this.selectionConfirmed.emit(
      this.selections().map((selection) => ({
        product: selection.product,
        quantity: Math.min(selection.quantity, selection.product.availableStock),
      })),
    );
    this.visible.set(false);
  }

  cancel(): void {
    this.visible.set(false);
  }

  buildPhotoUrl(photo: string | null): string | null {
    return buildApiFileUrl(photo);
  }

  rowClasses(product: PortalProduct): string {
    const base =
      'flex w-full items-start gap-3 border-0 p-3 text-left transition-colors hover:bg-surface-50 dark:hover:bg-surface-800/60';
    return this.isSelected(product.id)
      ? `${base} bg-primary/5 ring-1 ring-inset ring-primary`
      : `${base} bg-transparent`;
  }

  private persistFilters(): void {
    try {
      localStorage.setItem(
        SELECTOR_FILTERS_STORAGE_KEY,
        JSON.stringify({
          searchTerm: this.searchTerm(),
          categoryId: this.selectedCategory(),
        }),
      );
    } catch {
      return;
    }
  }

  private applyCategories(response: { content: PortalProduct[] }): void {
    const seen = new Set<string>();
    const options: CategoryOption[] = [{ label: 'Todos los departamentos', value: null }];
    for (const product of response.content) {
      if (product.categoryId && !seen.has(product.categoryId)) {
        seen.add(product.categoryId);
        options.push({ label: product.categoryName, value: product.categoryId });
      }
    }
    this.categoryOptions.set(options);
    this.categoriesLoaded = true;
  }

  private applyProducts(response: { content: PortalProduct[]; totalElements: number }): void {
    this.products.set(response.content);
    this.totalElements.set(response.totalElements);
  }

  private loadProducts(): void {
    this.loading.set(true);
    this.productsApi
      .list(
        this.searchTerm() || undefined,
        this.selectedCategory() || undefined,
        this.page(),
        this.pageSize,
      )
      .subscribe({
        next: (response) => {
          this.applyProducts(response);
          this.loading.set(false);
        },
        error: () => {
          this.products.set([]);
          this.totalElements.set(0);
          this.loading.set(false);
        },
      });
  }
}
