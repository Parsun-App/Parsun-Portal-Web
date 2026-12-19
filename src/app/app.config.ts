import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideZonelessChangeDetection,
} from '@angular/core';
import { provideRouter, RouteReuseStrategy } from '@angular/router';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { IonicRouteStrategy, provideIonicAngular } from '@ionic/angular';
import { providePrimeNG } from 'primeng/config';
import { provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { MessageService, ConfirmationService } from 'primeng/api';
import { DialogService } from 'primeng/dynamicdialog';
import { routes } from '@app/app.routes';
import { authInterceptor } from '@features/auth/interceptors';
import { apiUrlInterceptor } from '@core/http/api-url.interceptor';
import { environment } from '@env/environment';
import { PortalPreset } from '@core/theme/presets';
import { PRIMENG_ES_TRANSLATION } from '@core/i18n/primeng-es';
import { TokenStorageService } from '@core/storage/token-storage.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    provideIonicAngular(),
    provideAppInitializer(() => inject(TokenStorageService).initialize()),
    provideRouter(routes),
    provideHttpClient(withFetch(), withInterceptors([apiUrlInterceptor, authInterceptor])),
    providePrimeNG({
      license: environment.primeuiLicense,
      translation: PRIMENG_ES_TRANSLATION,
      theme: {
        preset: PortalPreset,
        options: {
          darkModeSelector: '.my-app-dark',
          cssLayer: {
            name: 'primeng',
            order: 'theme, base, primeng',
          },
        },
      },
    }),
    provideCharts(withDefaultRegisterables()),
    MessageService,
    ConfirmationService,
    DialogService,
  ],
};
