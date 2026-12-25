import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { IonApp } from '@ionic/angular';
import { PlatformService } from '@core/platform/platform.service';
import { LoadingOverlayComponent } from '@core/loading/loading-overlay.component';
import { SelectAllOnFocusDirective } from '@shared/directives/select-all-on-focus.directive';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, IonApp, LoadingOverlayComponent],
  hostDirectives: [SelectAllOnFocusDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './app.component.html',
})
export class AppComponent {
  protected readonly platform = inject(PlatformService);
}
