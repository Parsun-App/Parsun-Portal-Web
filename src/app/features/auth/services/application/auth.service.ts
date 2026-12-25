import { Injectable, inject, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { toObservable } from '@angular/core/rxjs-interop';
import { catchError, finalize, tap, Observable, of, throwError } from 'rxjs';
import { AuthApiService } from '@features/auth/services/api/auth-api.service';
import {
  ACCESS_TOKEN_KEY,
  CUSTOMER_KEY,
  REFRESH_TOKEN_KEY,
  TokenStorageService,
} from '@core/storage/token-storage.service';
import {
  CustomerSummary,
  PortalAuthResponse,
  ChangePasswordRequest,
} from '@features/auth/models/interfaces/auth.interface';

const INACTIVE_ACCOUNT_ERROR = 'Account is not active or portal access is disabled';
const INACTIVE_ACCOUNT_MESSAGE =
  'La cuenta no está activa o el acceso al portal está deshabilitado.';
const NON_UNIQUE_RESULT_ERROR = 'Query did not return a unique result: 2 results were returned';
const INVALID_CREDENTIALS_ERROR = 'Invalid RIF or password';
const INVALID_RIF_FORMAT_ERROR =
  'Invalid RIF format. Expected format: X-XXXXXXXX-X (e.g., J-12345678-9)';
const INVALID_CREDENTIALS_MESSAGE = 'Los datos introducidos son incorrectos.';
const INVALID_RIF_FORMAT_MESSAGE = 'El formato del RIF es inválido.';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly authApi = inject(AuthApiService);
  private readonly router = inject(Router);
  private readonly storage = inject(TokenStorageService);

  private readonly currentCustomerSignal = signal<CustomerSummary | null>(null);
  private readonly accessTokenSignal = signal<string | null>(null);
  private readonly refreshTokenSignal = signal<string | null>(null);
  private readonly loadingSignal = signal(false);
  private readonly errorSignal = signal<string | null>(null);

  readonly isAuthenticated = computed(() => this.accessTokenSignal() !== null);
  readonly currentUser = computed(() => this.currentCustomerSignal());
  readonly loading = computed(() => this.loadingSignal());
  readonly error = computed(() => this.errorSignal());
  readonly currentUser$ = toObservable(this.currentCustomerSignal);

  constructor() {
    this.loadAuthFromStorage();
  }

  login(rif: string, password: string): Promise<void> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    return new Promise((resolve) => {
      this.authApi
        .login({ rif, password })
        .pipe(
          tap((response) => this.setSession(response)),
          catchError((err) => {
            this.errorSignal.set(
              this.translateError(err.error?.message, 'Error al iniciar sesión'),
            );
            return throwError(() => err);
          }),
          finalize(() => this.loadingSignal.set(false)),
        )
        .subscribe({
          next: () => resolve(),
          error: () => resolve(),
        });
    });
  }

  logout(): void {
    const token = this.refreshTokenSignal();
    if (token) {
      this.authApi.logout(token).subscribe({
        error: () => {},
      });
    }
    this.clearSession();
    void this.router.navigate(['/auth/login']);
  }

  changePassword(request: ChangePasswordRequest): Observable<CustomerSummary> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    return this.authApi.changePassword(request).pipe(
      catchError((err) => {
        this.errorSignal.set(
          this.translateError(err.error?.message, 'Error al cambiar la contraseña'),
        );
        return throwError(() => err);
      }),
      finalize(() => this.loadingSignal.set(false)),
    );
  }

  refreshToken(): Observable<PortalAuthResponse | null> {
    const token = this.refreshTokenSignal();
    if (!token) {
      this.logout();
      return of(null);
    }

    return this.authApi.refresh(token).pipe(
      tap((response) => {
        const currentCustomer = this.currentCustomerSignal();
        this.accessTokenSignal.set(response.accessToken);
        this.refreshTokenSignal.set(response.refreshToken);
        if (currentCustomer) {
          this.currentCustomerSignal.set(currentCustomer);
        } else if (response.customer) {
          this.currentCustomerSignal.set(response.customer);
        }
        this.storage.setItem(ACCESS_TOKEN_KEY, response.accessToken);
        this.storage.setItem(REFRESH_TOKEN_KEY, response.refreshToken);
      }),
      catchError(() => {
        this.logout();
        return of(null);
      }),
    );
  }

  getAccessToken(): string | null {
    return this.accessTokenSignal();
  }

  getRefreshToken(): string | null {
    return this.refreshTokenSignal();
  }

  private setSession(response: PortalAuthResponse): void {
    this.accessTokenSignal.set(response.accessToken);
    this.refreshTokenSignal.set(response.refreshToken);
    this.currentCustomerSignal.set(response.customer);

    this.storage.setItem(ACCESS_TOKEN_KEY, response.accessToken);
    this.storage.setItem(REFRESH_TOKEN_KEY, response.refreshToken);
    this.storage.setItem(CUSTOMER_KEY, JSON.stringify(response.customer));
  }

  private translateError(message: string | undefined, fallback: string): string {
    if (!message) return fallback;
    if (message.trim().toLowerCase() === INACTIVE_ACCOUNT_ERROR.toLowerCase()) {
      return INACTIVE_ACCOUNT_MESSAGE;
    }
    const normalized = message.trim().toLowerCase();
    if (
      normalized === NON_UNIQUE_RESULT_ERROR.toLowerCase() ||
      normalized === INVALID_CREDENTIALS_ERROR.toLowerCase()
    ) {
      return INVALID_CREDENTIALS_MESSAGE;
    }
    if (normalized === INVALID_RIF_FORMAT_ERROR.toLowerCase()) {
      return INVALID_RIF_FORMAT_MESSAGE;
    }
    return message;
  }

  private clearSession(): void {
    this.accessTokenSignal.set(null);
    this.refreshTokenSignal.set(null);
    this.currentCustomerSignal.set(null);

    this.storage.removeItem(ACCESS_TOKEN_KEY);
    this.storage.removeItem(REFRESH_TOKEN_KEY);
    this.storage.removeItem(CUSTOMER_KEY);
  }

  private loadAuthFromStorage(): void {
    const accessToken = this.storage.getItem(ACCESS_TOKEN_KEY);
    const refreshToken = this.storage.getItem(REFRESH_TOKEN_KEY);
    const customer = this.storage.getItem(CUSTOMER_KEY);

    if (accessToken && refreshToken && customer) {
      try {
        this.accessTokenSignal.set(accessToken);
        this.refreshTokenSignal.set(refreshToken);
        this.currentCustomerSignal.set(JSON.parse(customer));
      } catch {
        this.clearSession();
      }
    }
  }
}
