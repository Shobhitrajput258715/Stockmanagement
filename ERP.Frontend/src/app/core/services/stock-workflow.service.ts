import { Injectable } from '@angular/core';
import { HttpParams } from '@angular/common/http';
import { BaseApiService } from './base-api/base-api.service';

export type StockRecord = Record<string, any> & {
  id: number;
  entryNumber?: string;
  invoiceNumber?: string;
  supplierName?: string;
  itemName?: string;
  status: string;
  stockEntryId?: number;
  deliveryDate?: string;
  deliveryNumber?: string;
  invoiceDate?: string | null;
  receivedDate?: string | null;
  unitPrice?: number | string | null;
  totalAmount?: number | string | null;
};
export interface StockPage {
  success: boolean;
  data: StockRecord[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
}
export interface StockResult<T> {
  success: boolean;
  data: T;
  message?: string;
}

@Injectable({ providedIn: 'root' })
export class StockWorkflowService extends BaseApiService {
  private readonly base = `${this.API_URL}/stock-workflow`;

  private params(values: Record<string, string | number>): HttpParams {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(values)) {
      if (value !== '' && value !== 0 && value !== undefined)
        params = params.set(key, String(value));
    }
    return params;
  }

  operationsDashboard() {
    return this.http.get<StockResult<Record<string, any>>>(`${this.base}/operations/dashboard`);
  }
  logisticsDashboard() {
    return this.http.get<StockResult<Record<string, any>>>(`${this.base}/logistics/dashboard`);
  }
  entries(filters: Record<string, string | number>) {
    return this.http.get<StockPage>(`${this.base}/entries`, { params: this.params(filters) });
  }
  entry(id: number) {
    return this.http.get<StockResult<StockRecord>>(`${this.base}/entries/${id}`);
  }
  createEntry(body: FormData) {
    return this.http.post<StockResult<StockRecord>>(`${this.base}/entries`, body);
  }
  updateEntry(id: number, body: Record<string, any>) {
    return this.http.patch<StockResult<StockRecord>>(`${this.base}/entries/${id}`, body);
  }
  deleteEntry(id: number) {
    return this.http.delete<StockResult<{ id: number; entryNumber: string }>>(
      `${this.base}/entries/${id}`,
    );
  }
  invoice(id: number) {
    return this.http.get(`${this.base}/entries/${id}/invoice`, { responseType: 'blob' });
  }
  attachInvoice(id: number, body: FormData) {
    return this.http.post<StockResult<StockRecord>>(`${this.base}/entries/${id}/invoice`, body);
  }
  send(id: number, remarks: string) {
    return this.http.post<StockResult<StockRecord>>(`${this.base}/entries/${id}/send`, { remarks });
  }
  accept(id: number, remarks: string) {
    return this.http.post<StockResult<StockRecord>>(`${this.base}/entries/${id}/accept`, {
      remarks,
    });
  }
  reject(id: number, reason: string) {
    return this.http.post<StockResult<StockRecord>>(`${this.base}/entries/${id}/reject`, {
      reason,
    });
  }
  addTracking(id: number, body: Record<string, any>) {
    return this.http.post<StockResult<StockRecord>>(`${this.base}/entries/${id}/tracking`, body);
  }
  deliveries(filters: Record<string, string | number>) {
    return this.http.get<StockPage>(`${this.base}/deliveries`, { params: this.params(filters) });
  }
  delivery(id: number) {
    return this.http.get<StockResult<StockRecord>>(`${this.base}/deliveries/${id}`);
  }
  createDelivery(body: Record<string, any>) {
    return this.http.post<StockResult<StockRecord>>(`${this.base}/deliveries`, body);
  }
  updateDelivery(id: number, body: Record<string, any>) {
    return this.http.patch<StockResult<StockRecord>>(`${this.base}/deliveries/${id}`, body);
  }
}
