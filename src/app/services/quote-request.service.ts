import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface QuotePreview {
  productId: string;
  productName: string;
  category?: string;
  sellerName?: string;
  productImage?: string;
  subject: string;
  defaultMessage: string;
  inboxSubject: string;
  inboxMessage: string;
}

export interface QuoteRequestResult {
  id: string;
  requestNumber: string;
  productId: string;
  conversationId?: string;
  communicationChannel: string;
  messageType: string;
  messageSubject: string;
  messageContent: string;
  requestStatus: string;
  copySentToBuyer: boolean;
  createdAt?: string;
}

export interface QuoteRequestPage {
  requests: QuoteRequestResult[];
  total: number;
}

@Injectable({ providedIn: 'root' })
export class QuoteRequestService {
  private buyerUrl = `${environment.apiBaseUrl}/buyer/quote-requests`;
  private adminUrl = `${environment.apiBaseUrl}/api/admin/quote-requests`;

  constructor(private http: HttpClient) {}

  preview(productId: string): Observable<QuotePreview> {
    const params = new HttpParams().set('productId', productId);
    return this.http.get<QuotePreview>(`${this.buyerUrl}/preview`, { params });
  }

  submit(body: {
    buyerId: string;
    productId: string;
    communicationChannel: string;
    messageType: string;
    customMessage?: string;
    sendCopyToBuyer: boolean;
  }): Observable<QuoteRequestResult> {
    return this.http.post<QuoteRequestResult>(this.buyerUrl, body);
  }

  history(buyerId: string, page = 0, size = 5): Observable<QuoteRequestPage> {
    const params = new HttpParams()
      .set('buyerId', buyerId)
      .set('page', page)
      .set('size', size);
    return this.http.get<QuoteRequestPage>(this.buyerUrl, { params });
  }

  adminList(page = 0, size = 20): Observable<QuoteRequestPage> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<QuoteRequestPage>(this.adminUrl, { params });
  }

  updateStatus(requestId: string, requestStatus: string): Observable<QuoteRequestResult> {
    return this.http.put<QuoteRequestResult>(`${this.adminUrl}/${requestId}/status`, { requestStatus });
  }
}
