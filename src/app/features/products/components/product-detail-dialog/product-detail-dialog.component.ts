import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { PortalProduct } from '@features/products/models';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { ImageModule } from 'primeng/image';
import { TagModule } from 'primeng/tag';
import { buildApiFileUrl } from '@shared/utils/api-file-url';

@Component({
  selector: 'app-product-detail-dialog',
  standalone: true,
  imports: [ButtonModule, CurrencyPipe, DialogModule, ImageModule, TagModule],
  templateUrl: './product-detail-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductDetailDialogComponent {
  readonly visible = model(false);
  readonly product = input<PortalProduct | null>(null);

  buildPhotoUrl(photo: string | null): string | null {
    return buildApiFileUrl(photo);
  }

  stockLabel(stock: number): string {
    if (stock <= 0) return 'Agotado';
    return stock === 1 ? '1 unidad' : `${stock} unidades`;
  }
}
