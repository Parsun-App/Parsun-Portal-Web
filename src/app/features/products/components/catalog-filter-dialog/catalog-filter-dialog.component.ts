import { ChangeDetectionStrategy, Component, input, model, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { MultiSelectModule } from 'primeng/multiselect';

export interface CatalogCategoryOption {
  label: string;
  value: string;
}

@Component({
  selector: 'app-catalog-filter-dialog',
  standalone: true,
  imports: [ButtonModule, DialogModule, FormsModule, MultiSelectModule],
  templateUrl: './catalog-filter-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogFilterDialogComponent {
  readonly visible = model(false);
  readonly categories = input<CatalogCategoryOption[]>([]);
  readonly confirmed = output<string[]>();

  protected readonly selectedCategoryIds = signal<string[]>([]);

  protected onShow(): void {
    this.selectedCategoryIds.set([]);
  }

  protected onConfirm(): void {
    this.confirmed.emit([...this.selectedCategoryIds()]);
    this.visible.set(false);
  }

  protected onCancel(): void {
    this.visible.set(false);
  }
}
