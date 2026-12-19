import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { PortalQuoteList, PortalQuoteDetail } from '@features/quotes/models';
import type { PagedResponse } from '@shared/models';

export interface PortalQuoteSummary {
  pendingCount: number;
  totalAmount: number;
}

export interface CreateQuoteLineRequest {
  productId: string;
  quantity: number;
  unitPrice: number;
}

export interface CreateQuoteRequest {
  notes?: string;
  expiryDate?: string;
  lines: CreateQuoteLineRequest[];
}

export interface UpdateQuoteRequest {
  notes?: string;
  lines: CreateQuoteLineRequest[];
}

@Injectable({ providedIn: 'root' })
export class QuotesApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/portal/quotes`;

  list(
    params?: {
      search?: string;
      dateFrom?: string;
      dateTo?: string;
      statuses?: string[];
    },
    page: number = 0,
    size: number = 10,
  ): Observable<PagedResponse<PortalQuoteList>> {
    let httpParams = new HttpParams().set('page', page).set('size', size);
    if (params?.search) httpParams = httpParams.set('search', params.search);
    if (params?.dateFrom) httpParams = httpParams.set('dateFrom', params.dateFrom);
    if (params?.dateTo) httpParams = httpParams.set('dateTo', params.dateTo);
    if (params?.statuses?.length) httpParams = httpParams.set('status', params.statuses.join(','));
    return this.http.get<PagedResponse<PortalQuoteList>>(this.baseUrl, { params: httpParams });
  }

  getSummary(params?: {
    search?: string;
    dateFrom?: string;
    dateTo?: string;
    statuses?: string[];
  }): Observable<PortalQuoteSummary> {
    let httpParams = new HttpParams();
    if (params?.search) httpParams = httpParams.set('search', params.search);
    if (params?.dateFrom) httpParams = httpParams.set('dateFrom', params.dateFrom);
    if (params?.dateTo) httpParams = httpParams.set('dateTo', params.dateTo);
    if (params?.statuses?.length) httpParams = httpParams.set('status', params.statuses.join(','));
    return this.http.get<PortalQuoteSummary>(`${this.baseUrl}/summary`, { params: httpParams });
  }

  getById(id: string): Observable<PortalQuoteDetail> {
    return this.http.get<PortalQuoteDetail>(`${this.baseUrl}/${id}`);
  }

  create(request: CreateQuoteRequest): Observable<PortalQuoteDetail> {
    return this.http.post<PortalQuoteDetail>(this.baseUrl, request);
  }

  cancel(id: string, reason: string): Observable<void> {
    return this.http.patch<void>(`${this.baseUrl}/${id}/cancel`, { reason });
  }

  update(id: string, request: UpdateQuoteRequest): Observable<PortalQuoteDetail> {
    return this.http.put<PortalQuoteDetail>(`${this.baseUrl}/${id}`, request);
  }

  convertToOrder(id: string): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/${id}/convert`, {});
  }
}
