import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface AuditCodeItem {
  name: string;
  value: string;
  icon: string;
  iconType: string;
}

export interface BusinessAuditEvent {
  id: string;
  context: AuditCodeItem;
  category: AuditCodeItem;
  eventType: AuditCodeItem;
  actions: AuditCodeItem;
  eventMessage: string;
  eventTime: number;
  createdAt: number;
  userName?: string;
  email?: string;
  clientIp?: string;
  resourceName?: string;
  resourceType?: string;
}

export interface BusinessAuditPage {
  events: BusinessAuditEvent[];
  total: number;
  page: number;
  size: number;
}

export interface AuditConfigRow {
  auditId: string;
  context: AuditCodeItem;
  category: AuditCodeItem;
  eventType: AuditCodeItem;
  action: AuditCodeItem;
  status: boolean;
}

export interface AuditAccess {
  canView: boolean;
  canExport: boolean;
  canUpdateSettings: boolean;
  language: string;
}

export interface AuditExportJob {
  id: string;
  name: string;
  status: string;
  fileSize: number;
  scheduledAt: number;
  finishedAt?: number;
  createdBy: string;
}

@Injectable({ providedIn: 'root' })
export class AdminAuditLogService {
  private legacyUrl = `${environment.apiBaseUrl}/admin/audit-logs`;
  private eventsUrl = `${environment.apiBaseUrl}/api/admin/audit-events`;
  private configUrl = `${environment.apiBaseUrl}/api/admin/audit-config`;
  private jobsUrl = `${environment.apiBaseUrl}/api/admin/audit-export-jobs`;

  constructor(private http: HttpClient) {}

  getAuditLogs(actorType?: string, status?: string, query?: string, from?: string, to?: string, page = 0, size = 20): Observable<any> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (actorType) params = params.set('actorType', actorType);
    if (status) params = params.set('status', status);
    if (query) params = params.set('q', query);
    if (from) params = params.set('from', from);
    if (to) params = params.set('to', to);
    return this.http.get<any>(this.legacyUrl, { params });
  }

  access(): Observable<AuditAccess> {
    return this.http.get<AuditAccess>(`${this.eventsUrl}/access`);
  }

  events(body: any, page: number, size = 25): Observable<BusinessAuditPage> {
    return this.http.post<BusinessAuditPage>(`${this.eventsUrl}/events?page=${page}&size=${size}`, body || {});
  }

  contexts(): Observable<AuditCodeItem[]> {
    return this.http.get<AuditCodeItem[]>(`${this.configUrl}/list`);
  }

  categories(context: string): Observable<AuditCodeItem[]> {
    return this.http.get<AuditCodeItem[]>(`${this.configUrl}/list/${context}`);
  }

  eventTypes(context: string, category: string): Observable<AuditCodeItem[]> {
    return this.http.get<AuditCodeItem[]>(`${this.eventsUrl}/list/${context}/${category}`);
  }

  actions(context: string, category: string, eventType: string): Observable<AuditCodeItem[]> {
    return this.http.get<AuditCodeItem[]>(`${this.eventsUrl}/list/${context}/${category}/${eventType}`);
  }

  settings(context: string, category: string): Observable<AuditConfigRow[]> {
    return this.http.get<AuditConfigRow[]>(`${this.configUrl}/${context}/${category}`);
  }

  saveSettings(rows: { auditId: string; value: boolean }[]): Observable<{ message: string }> {
    return this.http.put<{ message: string }>(this.configUrl, {
      auditConfigUpdateBeanList: rows.map((row) => ({ auditId: row.auditId, value: row.value }))
    });
  }

  setLanguage(language: string): Observable<{ message: string }> {
    return this.http.put<{ message: string }>(`${this.configUrl}/language`, { language });
  }

  preload(): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.configUrl}/preload`, {});
  }

  earliest(): Observable<{ earliest?: string }> {
    return this.http.get<{ earliest?: string }>(`${this.configUrl}/count-all-from-date`);
  }

  resources(name: string): Observable<{ resourceId: string; resourceName: string; removed: boolean }[]> {
    let params = new HttpParams().set('type', 'PRODUCT').set('page', 0).set('size', 20);
    if (name) params = params.set('name', name);
    return this.http.get<any[]>(`${this.configUrl}/resources`, { params });
  }

  export(request: unknown, watermark?: File): Observable<{ message: string }> {
    const form = new FormData();
    form.append('request', JSON.stringify(request));
    if (watermark) form.append('watermarkFile', watermark);
    return this.http.post<{ message: string }>(`${this.eventsUrl}/audit-export`, form);
  }

  jobs(): Observable<{ jobs: AuditExportJob[]; total: number }> {
    return this.http.get<{ jobs: AuditExportJob[]; total: number }>(`${this.jobsUrl}?page=0&size=20`);
  }

  download(id: string): Observable<Blob> {
    return this.http.get(`${this.jobsUrl}/${id}/file`, { responseType: 'blob' });
  }
}
