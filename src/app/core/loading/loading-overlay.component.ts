import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LoadingOverlayService } from '@core/loading/loading-overlay.service';

@Component({
  selector: 'app-loading-overlay',
  standalone: true,
  templateUrl: './loading-overlay.component.html',
  styleUrls: ['./loading-overlay.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoadingOverlayComponent {
  private readonly overlay = inject(LoadingOverlayService);
  readonly loading = this.overlay.loading;
}
