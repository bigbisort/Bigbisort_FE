import { Component, OnInit } from '@angular/core';
import { QuoteRequestResult, QuoteRequestService } from 'src/app/services/quote-request.service';

@Component({
  selector: 'app-admin-quote-requests',
  templateUrl: './admin-quote-requests.component.html',
  styleUrls: ['./admin-quote-requests.component.scss'],
  standalone: false
})
export class AdminQuoteRequestsComponent implements OnInit {
  requests: QuoteRequestResult[] = [];
  selected: QuoteRequestResult | null = null;
  error = '';
  saving = false;

  constructor(private quoteRequestService: QuoteRequestService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.quoteRequestService.adminList(0, 20).subscribe({
      next: (page) => {
        this.requests = page.requests || [];
        this.error = '';
      },
      error: () => (this.error = 'Could not load quotation requests.')
    });
  }

  open(request: QuoteRequestResult): void {
    this.selected = this.selected?.id === request.id ? null : request;
  }

  setStatus(request: QuoteRequestResult, requestStatus: string): void {
    if (this.saving || request.requestStatus === requestStatus) return;
    this.saving = true;
    this.quoteRequestService.updateStatus(request.id, requestStatus).subscribe({
      next: (updated) => {
        this.saving = false;
        this.requests = this.requests.map((item) => item.id === updated.id ? updated : item);
        if (this.selected?.id === updated.id) this.selected = updated;
      },
      error: () => {
        this.saving = false;
        this.error = 'Could not update the request status.';
      }
    });
  }
}
