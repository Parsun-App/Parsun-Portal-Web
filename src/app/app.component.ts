import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { IonApp } from '@ionic/angular';
import { PlatformService } from '@core/platform/platform.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, IonApp],
  templateUrl: './app.component.html',
})
export class AppComponent {
  protected readonly platform = inject(PlatformService);
}
