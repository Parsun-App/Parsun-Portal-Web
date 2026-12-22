import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { PortalOrderList, PortalOrderDetail } from '@features/orders/models';
import type { PagedResponse } from '@shared/models';
import type { OrderPaymentRequest } from '@features/payments/services/api/payments-api.service';
import type { PortalPaymentDetail } from '@features/payments/models';

export interface PortalOrderSummary {
  pendingCount: number;
  totalAmount: number;
}

export interface PortalCreditStatus {
  creditLimit: number;
  balanceInFavor: number;
  currentDebt: number;
  pendingOrdersAmount: number;
  availableCredit: number;
}

export interface CreateOrderLineRequest {
  productId: string;
  quantity: number;
  unitPrice: number;
}

export interface CreateOrderRequest {
  notes?: string;
  lines: CreateOrderLineRequest[];
}

export interface UpdateOrderRequest {
  notes?: string;
  lines: CreateOrderLineRequest[];
}

@Injectable({ providedIn: 'root' })
export class OrdersApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/portal/orders`;

  list(
    params?: {
      search?: string;
      dateFrom?: string;
      dateTo?: string;
      statuses?: string[];
    },
    page: number = 0,
    size: number = 10,
  ): Observable<PagedResponse<PortalOrderList>> {
    let httpParams = new HttpParams().set('page', page).set('size', size);
    if (params?.search) httpParams = httpParams.set('search', params.search);
    if (params?.dateFrom) httpParams = httpParams.set('dateFrom', params.dateFrom);
    if (params?.dateTo) httpParams = httpParams.set('dateTo', params.dateTo);
    if (params?.statuses?.length) httpParams = httpParams.set('status', params.statuses.join(','));
    return this.http.get<PagedResponse<PortalOrderList>>(this.baseUrl, { params: httpParams });
  }

  getSummary(params?: {
    search?: string;
    dateFrom?: string;
    dateTo?: string;
    statuses?: string[];
  }): Observable<PortalOrderSummary> {
    let httpParams = new HttpParams();
    if (params?.search) httpParams = httpParams.set('search', params.search);
    if (params?.dateFrom) httpParams = httpParams.set('dateFrom', params.dateFrom);
    if (params?.dateTo) httpParams = httpParams.set('dateTo', params.dateTo);
    if (params?.statuses?.length) httpParams = httpParams.set('status', params.statuses.join(','));
    return this.http.get<PortalOrderSummary>(`${this.baseUrl}/summary`, { params: httpParams });
  }

  getById(id: string): Observable<PortalOrderDetail> {
    return this.http.get<PortalOrderDetail>(`${this.baseUrl}/${id}`);
  }

  getCredit(): Observable<PortalCreditStatus> {
    return this.http.get<PortalCreditStatus>(`${this.baseUrl}/credit`);
  }

  attachPayment(
    orderId: string,
    request: OrderPaymentRequest,
    files?: File | File[],
  ): Observable<PortalPaymentDetail> {
    const formData = new FormData();
    formData.append('request', new Blob([JSON.stringify(request)], { type: 'application/json' }));
    if (Array.isArray(files)) {
      for (const file of files) formData.append('justificantes[]', file);
    } else if (files) {
      formData.append('justificante', files);
    }
    return this.http.post<PortalPaymentDetail>(`${this.baseUrl}/${orderId}/payment`, formData);
  }

  create(request: CreateOrderRequest): Observable<PortalOrderDetail> {
    return this.http.post<PortalOrderDetail>(this.baseUrl, request);
  }

  update(id: string, request: UpdateOrderRequest): Observable<PortalOrderDetail> {
    return this.http.put<PortalOrderDetail>(`${this.baseUrl}/${id}`, request);
  }

  confirm(id: string): Observable<void> {
    return this.http.patch<void>(`${this.baseUrl}/${id}/confirm`, {});
  }

  cancel(id: string, reason: string): Observable<void> {
    return this.http.patch<void>(`${this.baseUrl}/${id}/cancel`, { reason });
  }
}
