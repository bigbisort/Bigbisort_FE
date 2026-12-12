import { Component, OnInit } from '@angular/core';
import {
  AdminAuditLogService,
  AuditAccess,
  AuditCodeItem,
  AuditConfigRow,
  AuditExportJob,
  BusinessAuditEvent
} from 'src/app/services/admin-audit-log.service';

@Component({
  selector: 'app-admin-audit-log',
  templateUrl: './admin-audit-log.component.html',
  styleUrls: ['./admin-audit-log.component.scss'],
  standalone: false
})
export class AdminAuditLogComponent implements OnInit {
  access: AuditAccess = { canView: true, canExport: true, canUpdateSettings: true, language: 'en' };
  events: BusinessAuditEvent[] = [];
  total = 0;
  page = 0;
  readonly pageSize = 8;
  loading = false;
  notice = '';
  error = '';

  settingsOpen = false;
  exportOpen = false;
  jobsOpen = false;

  search = '';
  from = '';
  to = '';
  context = '';
  category = '';
  eventType = '';
  action = '';
  contexts: AuditCodeItem[] = [];
  categories: AuditCodeItem[] = [];
  eventTypes: AuditCodeItem[] = [];
  actions: AuditCodeItem[] = [];

  settingsContext = '';
  settingsCategory = '';
  settingsCategories: AuditCodeItem[] = [];
  settingsRows: AuditConfigRow[] = [];
  originalStatus = new Map<string, boolean>();
  settingsLanguage = 'en';

  jobName = '';
  exportFormat = 'CSV';
  watermark = 'NONE';
  watermarkText = '';
  watermarkFile: File | null = null;
  exportLanguage = 'en';
  exportSearch = '';
  exportFrom = '';
  exportTo = '';
  exportContext = '';
  exportCategory = '';
  exportEventType = '';
  exportAction = '';
  exportCategories: AuditCodeItem[] = [];
  exportEventTypes: AuditCodeItem[] = [];
  exportActions: AuditCodeItem[] = [];
  jobs: AuditExportJob[] = [];

  private request = 0;
  private searchTimer?: ReturnType<typeof setTimeout>;

  constructor(private audit: AdminAuditLogService) {}

  ngOnInit(): void {
    this.jobName = this.defaultJobName();
    this.audit.access().subscribe({
      next: (access) => {
        this.access = access;
        this.settingsLanguage = access.language || 'en';
      },
      error: () => (this.error = 'Audit log is available to administrators.')
    });
    const end = new Date();
    const start = new Date(end);
    start.setDate(start.getDate() - 7);
    start.setHours(0, 0, 0, 0);
    this.from = this.toLocalInput(start.toISOString());
    this.to = this.toLocalInput(end.toISOString());
    this.audit.contexts().subscribe({ next: (rows) => (this.contexts = rows || []), error: () => (this.contexts = []) });
    this.load(0);
  }

  get canExport(): boolean {
    return this.access.canExport;
  }

  get showingStart(): number {
    return this.total === 0 ? 0 : this.page * this.pageSize + 1;
  }

  get showingEnd(): number {
    return Math.min(this.total, (this.page + 1) * this.pageSize);
  }

  get pageCount(): number {
    return Math.max(1, Math.ceil(this.total / this.pageSize));
  }

  get pageButtons(): Array<number | '...'> {
    const last = this.pageCount;
    const current = this.page + 1;
    if (last <= 6) return Array.from({ length: last }, (_, index) => index + 1);
    const buttons: Array<number | '...'> = [1];
    if (current > 3) buttons.push('...');
    for (let number = Math.max(2, current - 1); number <= Math.min(last - 1, current + 1); number++) buttons.push(number);
    if (current < last - 2) buttons.push('...');
    buttons.push(last);
    return buttons;
  }

  get settingsDirty(): boolean {
    return this.settingsRows.some((row) => this.originalStatus.get(row.auditId) !== row.status);
  }

  iconClass(icon: string | undefined): string {
    const name = (icon || '').toLowerCase();
    if (name.includes('sign-in')) return 'bi-box-arrow-in-right';
    if (name.includes('sign-out')) return 'bi-box-arrow-right';
    if (name.includes('user-lock') || name.includes('lock')) return 'bi-lock';
    if (name.includes('users')) return 'bi-people';
    if (name.includes('user')) return 'bi-person';
    if (name.includes('cog')) return 'bi-gear';
    if (name.includes('list')) return 'bi-list-ul';
    if (name.includes('box') || name.includes('app-store')) return 'bi-box';
    if (name.includes('history') || name.includes('clock')) return 'bi-clock-history';
    if (name.includes('times') || name.includes('ban')) return 'bi-x-circle';
    if (name.includes('plus')) return 'bi-plus-circle';
    if (name.includes('edit')) return 'bi-pencil';
    if (name.includes('trash')) return 'bi-trash';
    if (name.includes('upload')) return 'bi-upload';
    if (name.includes('download')) return 'bi-download';
    if (name.includes('clipboard') || name.includes('check')) return 'bi-check-circle';
    if (name.includes('tasks')) return 'bi-list-task';
    if (name.includes('laptop')) return 'bi-laptop';
    return 'bi-circle';
  }

  stamp(epoch: number): string {
    const date = new Date(epoch);
    const month = date.toLocaleString('en-US', { month: 'short' });
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${month} ${date.getDate()}, ${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  }

  statusKind(event: BusinessAuditEvent): 'success' | 'failed' | 'neutral' {
    const name = event.actions?.name;
    if (name === 'SUCCESS' || name === 'APPROVE') return 'success';
    if (name === 'FAILURE' || name === 'REJECT') return 'failed';
    return 'neutral';
  }

  statusLabel(event: BusinessAuditEvent): string {
    const kind = this.statusKind(event);
    if (kind === 'success') return 'Success';
    if (kind === 'failed') return 'Failed';
    return event.actions?.value || 'Info';
  }

  iconTone(event: BusinessAuditEvent): string {
    if (this.statusKind(event) === 'failed') return 'tone-danger';
    const name = event.eventType?.name || '';
    if (name === 'LOGIN' || name === 'LOGOUT' || name === 'USERS') return 'tone-blue';
    if (name === 'PRODUCT' || name === 'APPROVE') return 'tone-green';
    if (name === 'AUDIT' || name === 'BACKGROUND_JOBS') return 'tone-slate';
    return 'tone-violet';
  }

  dotColor(seed: string | undefined): string {
    const colors = ['#22c55e', '#3b82f6', '#f59e0b', '#8b5cf6', '#14b8a6'];
    const text = seed || 'unknown';
    let hash = 0;
    for (let index = 0; index < text.length; index++) hash = (hash + text.charCodeAt(index)) % colors.length;
    return colors[hash];
  }

  resourceKind(type: string | undefined): string {
    if (!type) return '';
    if (type === 'PRODUCT') return 'Product';
    return type.charAt(0) + type.slice(1).toLowerCase();
  }

  onSearchInput(): void {
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.load(0), 300);
  }

  onListDates(): void {
    this.load(0);
  }

  onListContext(value: string): void {
    this.context = value;
    this.category = '';
    this.eventType = '';
    this.action = '';
    this.categories = [];
    this.eventTypes = [];
    this.actions = [];
    if (value) this.audit.categories(value).subscribe((rows) => (this.categories = rows || []));
    this.load(0);
  }

  onListCategory(value: string): void {
    this.category = value;
    this.eventType = '';
    this.action = '';
    this.eventTypes = [];
    this.actions = [];
    if (value && this.context) this.audit.eventTypes(this.context, value).subscribe((rows) => (this.eventTypes = rows || []));
    this.load(0);
  }

  onListEventType(value: string): void {
    this.eventType = value;
    this.action = '';
    this.actions = [];
    if (value && this.context && this.category) {
      this.audit.actions(this.context, this.category, value).subscribe((rows) => (this.actions = rows || []));
    }
    this.load(0);
  }

  onListAction(value: string): void {
    this.action = value;
    this.load(0);
  }

  clearFilters(): void {
    this.search = '';
    this.from = '';
    this.to = '';
    this.context = '';
    this.category = '';
    this.eventType = '';
    this.action = '';
    this.categories = [];
    this.eventTypes = [];
    this.actions = [];
    this.load(0);
  }

  go(page: number): void {
    if (page < 0 || page >= this.pageCount || page === this.page) return;
    this.load(page);
  }

  openSettings(): void {
    this.settingsOpen = true;
    this.settingsContext = this.context || (this.contexts[0]?.name ?? '');
    this.onSettingsContext(this.settingsContext);
  }

  onSettingsContext(value: string): void {
    this.settingsContext = value;
    this.settingsCategory = '';
    this.settingsRows = [];
    this.audit.categories(value).subscribe((rows) => {
      this.settingsCategories = rows || [];
      if (this.settingsCategories.length) this.onSettingsCategory(this.settingsCategories[0].name);
    });
  }

  onSettingsCategory(value: string): void {
    this.settingsCategory = value;
    this.audit.settings(this.settingsContext, value).subscribe((rows) => {
      this.settingsRows = rows || [];
      this.originalStatus = new Map(this.settingsRows.map((row) => [row.auditId, row.status]));
    });
  }

  saveSettings(): void {
    const changed = this.settingsRows
      .filter((row) => this.originalStatus.get(row.auditId) !== row.status)
      .map((row) => ({ auditId: row.auditId, value: row.status }));
    this.audit.saveSettings(changed).subscribe({
      next: (result) => {
        this.notice = result.message;
        this.settingsOpen = false;
        this.load(0);
      },
      error: () => (this.error = 'The audit switches were not saved.')
    });
  }

  saveLanguage(): void {
    this.audit.setLanguage(this.settingsLanguage).subscribe({
      next: (result) => {
        this.notice = result.message;
        this.access.language = this.settingsLanguage;
        this.load(0);
      },
      error: () => (this.error = 'The audit language was not saved.')
    });
  }

  loadCatalog(): void {
    this.audit.preload().subscribe({
      next: (result) => {
        this.notice = result.message;
        this.audit.contexts().subscribe((rows) => (this.contexts = rows || []));
      },
      error: () => (this.error = 'The audit catalog was not loaded.')
    });
  }

  openExport(): void {
    this.exportOpen = true;
    this.jobName = this.defaultJobName();
    this.exportFormat = 'CSV';
    this.watermark = 'NONE';
    this.watermarkText = '';
    this.watermarkFile = null;
    this.exportSearch = this.search;
    this.exportFrom = this.from;
    this.exportTo = this.to;
    this.exportContext = this.context;
    this.exportCategory = this.category;
    this.exportEventType = this.eventType;
    this.exportAction = this.action;
    this.exportCategories = this.categories.slice();
    this.exportEventTypes = this.eventTypes.slice();
    this.exportActions = this.actions.slice();
  }

  clearExportFilters(): void {
    this.exportSearch = '';
    this.exportFrom = '';
    this.exportTo = '';
    this.exportContext = '';
    this.exportCategory = '';
    this.exportEventType = '';
    this.exportAction = '';
    this.exportCategories = [];
    this.exportEventTypes = [];
    this.exportActions = [];
  }

  onExportContext(value: string): void {
    this.exportContext = value;
    this.exportCategory = '';
    this.exportEventType = '';
    this.exportAction = '';
    this.exportCategories = [];
    this.exportEventTypes = [];
    this.exportActions = [];
    if (value) this.audit.categories(value).subscribe((rows) => (this.exportCategories = rows || []));
  }

  onExportCategory(value: string): void {
    this.exportCategory = value;
    this.exportEventType = '';
    this.exportAction = '';
    this.exportEventTypes = [];
    this.exportActions = [];
    if (value && this.exportContext) {
      this.audit.eventTypes(this.exportContext, value).subscribe((rows) => (this.exportEventTypes = rows || []));
    }
  }

  onExportEventType(value: string): void {
    this.exportEventType = value;
    this.exportAction = '';
    this.exportActions = [];
    if (value && this.exportContext && this.exportCategory) {
      this.audit.actions(this.exportContext, this.exportCategory, value).subscribe((rows) => (this.exportActions = rows || []));
    }
  }

  onFormat(value: string): void {
    this.exportFormat = value;
    if (value !== 'PDF') this.watermark = 'NONE';
  }

  onWatermarkFile(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (file.type !== 'image/png' || file.size > 2_000_000) {
      this.error = 'The watermark must be a PNG of at most 2 MB.';
      this.watermarkFile = null;
      return;
    }
    this.watermarkFile = file;
  }

  submitExport(): void {
    const body = {
      auditInputParams: {
        jobName: this.jobName.trim(),
        startDate: this.exportFrom ? new Date(this.exportFrom).toISOString() : null,
        endDate: this.exportTo ? new Date(this.exportTo).toISOString() : null,
        context: this.exportContext || null,
        category: this.exportCategory || null,
        eventType: this.exportEventType || null,
        actions: this.exportAction || null,
        productIds: [],
        search: this.exportSearch || null,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
      },
      auditOutputParams: {
        auditExportOption: this.exportFormat,
        language: this.exportLanguage,
        watermarkOption: this.exportFormat === 'PDF' ? this.watermark : 'NONE',
        watermarkText: this.watermark === 'TEXT' ? this.watermarkText : ''
      }
    };
    this.audit.export(body, this.watermark === 'IMAGE' ? this.watermarkFile || undefined : undefined).subscribe({
      next: (result) => {
        this.notice = result.message;
        this.exportOpen = false;
      },
      error: (err) => (this.error = err?.error?.message || 'The export was not scheduled.')
    });
  }

  openJobs(): void {
    this.jobsOpen = true;
    this.audit.jobs().subscribe({ next: (page) => (this.jobs = page.jobs || []), error: () => (this.jobs = []) });
  }

  download(job: AuditExportJob): void {
    if (job.status !== 'COMPLETED') return;
    this.audit.download(job.id).subscribe((blob) => {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `${job.name}.zip`;
      link.click();
      URL.revokeObjectURL(link.href);
    });
  }

  private load(page: number): void {
    const request = ++this.request;
    this.page = page;
    this.loading = true;
    this.error = '';
    this.audit.events({
      search: this.search || null,
      from: this.from ? new Date(this.from).toISOString() : null,
      to: this.to ? new Date(this.to).toISOString() : null,
      context: this.context || null,
      category: this.category || null,
      type: this.eventType || null,
      action: this.action || null,
      productIds: []
    }, page, this.pageSize).subscribe({
      next: (result) => {
        if (request !== this.request) return;
        this.total = result.total || 0;
        this.events = result.events || [];
        this.loading = false;
      },
      error: () => {
        if (request !== this.request) return;
        this.loading = false;
        this.events = [];
        this.total = 0;
        this.error = 'The audit log could not be loaded.';
      }
    });
  }

  private toLocalInput(iso: string | null): string {
    if (!iso) return '';
    const date = new Date(iso);
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  private defaultJobName(): string {
    const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
    return `AUDIT - ${stamp}`.slice(0, 30);
  }
}
