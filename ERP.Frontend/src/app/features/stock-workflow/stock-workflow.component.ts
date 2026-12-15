import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { Subscription } from 'rxjs';
import { StockRecord, StockWorkflowService } from '../../core/services/stock-workflow.service';

type StockView = 'operationsDashboard' | 'newEntry' | 'invoiceManagement' | 'stockInfo' | 'stockHistory' | 'sentToLogistics' | 'logisticsDashboard' | 'incomingStock' | 'receivedStock' | 'stockTracking' | 'deliveryManagement' | 'deliveryHistory';

@Component({
  selector: 'app-stock-workflow',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, RouterLinkActive],
  templateUrl: './stock-workflow.component.html',
  styleUrl: './stock-workflow.component.css',
})
export class StockWorkflowComponent implements OnInit, OnDestroy {
  private readonly api = inject(StockWorkflowService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly cd = inject(ChangeDetectorRef);
  private routeSub?: Subscription;
  private requestSub?: Subscription;

  view: StockView = 'operationsDashboard';
  dashboard: Record<string, any> | null = null;
  rows: StockRecord[] = [];
  deliveries: StockRecord[] = [];
  eligibleStock: StockRecord[] = [];
  selected: StockRecord | null = null;
  selectedDelivery: StockRecord | null = null;
  loading = false;
  saving = false;
  error = '';
  notice = '';
  private nextNotice = '';
  search = '';
  statusFilter = '';
  from = '';
  to = '';
  page = 1;
  pageSize = 20;
  sortBy = 'createdAt';
  sortOrder: 'asc' | 'desc' = 'desc';
  total = 0;
  totalPages = 0;
  entryMode: 'create' | 'edit' = 'create';
  invoiceFile?: File;
  invoicePreviewUrl = '';
  deliveryEditId: number | null = null;

  form: Record<string, any> = this.emptyEntry();
  trackingForm = { status: 'PROCESSING', location: '', remarks: '' };
  deliveryForm: Record<string, any> = this.emptyDelivery();

  readonly operationsLinks = [
    { label: 'Dashboard', path: '/operations' },
    { label: 'New Stock Entry', path: '/operations/new-stock' },
    { label: 'Invoice Management', path: '/operations/invoices' },
    { label: 'Stock Information', path: '/operations/stock-information' },
    { label: 'Stock History', path: '/operations/stock-history' },
    { label: 'Send Stock to Logistics', path: '/operations/sent-to-logistics' },
  ];
  readonly logisticsLinks = [
    { label: 'Dashboard', path: '/logistics/dashboard-overview' },
    { label: 'Incoming Stock', path: '/logistics/incoming-stock' },
    { label: 'Received Stock', path: '/logistics/received-stock' },
    { label: 'Stock Tracking', path: '/logistics/stock-tracking' },
    { label: 'Delivery Management', path: '/logistics/delivery-management' },
    { label: 'Delivery History', path: '/logistics/delivery-history' },
  ];

  ngOnInit(): void {
    this.routeSub = this.route.data.subscribe(data => {
      this.view = data['stockView'] as StockView;
      this.selected = null;
      this.selectedDelivery = null;
      this.notice = this.nextNotice;
      this.nextNotice = '';
      this.search = '';
      this.statusFilter = '';
      this.from = '';
      this.to = '';
      this.page = 1;
      this.load();
    });
  }

  ngOnDestroy(): void {
    this.routeSub?.unsubscribe();
    this.requestSub?.unsubscribe();
    if (this.invoicePreviewUrl) URL.revokeObjectURL(this.invoicePreviewUrl);
  }

  get isOperations(): boolean { return ['operationsDashboard', 'newEntry', 'invoiceManagement', 'stockInfo', 'stockHistory', 'sentToLogistics'].includes(this.view); }
  get isLogistics(): boolean { return !this.isOperations; }
  get links() { return this.isOperations ? this.operationsLinks : this.logisticsLinks; }
  get title(): string {
    const titles: Record<StockView, string> = {
      operationsDashboard: 'Operations Dashboard', newEntry: 'New Stock Entry', invoiceManagement: 'Invoice Management', stockInfo: 'Stock Information',
      stockHistory: 'Stock History', sentToLogistics: 'Sent to Logistics',
      logisticsDashboard: 'Logistics Dashboard', incomingStock: 'Incoming Stock', receivedStock: 'Received Stock',
      stockTracking: 'Stock Tracking', deliveryManagement: 'Delivery Management', deliveryHistory: 'Delivery History',
    };
    return titles[this.view] || 'Stock Workflow';
  }

  private emptyEntry(): Record<string, any> {
    return { invoiceNumber: '', invoiceDate: '', supplierName: '', supplierContact: '', itemName: '', itemDescription: '', category: '', quantity: 1, unit: 'pcs', unitPrice: '', totalAmount: '', warehouse: '', receivedDate: '', remarks: '' };
  }

  private emptyDelivery(): Record<string, any> {
    return { stockEntryId: '', deliveryDate: '', destination: '', receiverName: '', receiverContact: '', transportDetails: '', trackingNumber: '', remarks: '' };
  }

  private done(): void { this.cd.markForCheck(); }

  private fail(error: any): void {
    this.error = error?.error?.message || error?.message || 'The request failed. Please try again.';
    this.loading = false;
    this.saving = false;
    this.done();
  }

  load(): void {
    this.error = '';
    this.loading = true;
    this.dashboard = null;
    if (this.view === 'operationsDashboard') {
      this.requestSub = this.api.operationsDashboard().subscribe({ next: r => { this.dashboard = r.data; this.loading = false; this.done(); }, error: e => this.fail(e) });
    } else if (this.view === 'logisticsDashboard') {
      this.requestSub = this.api.logisticsDashboard().subscribe({ next: r => { this.dashboard = r.data; this.loading = false; this.done(); }, error: e => this.fail(e) });
    } else if (this.view === 'deliveryManagement' || this.view === 'deliveryHistory') {
      this.loadDeliveries();
    } else if (this.view !== 'newEntry') {
      this.loadEntries();
    } else {
      const editId = Number(this.route.snapshot.paramMap.get('id'));
      if (editId > 0) this.loadEntryForEdit(editId);
      else { this.entryMode = 'create'; this.form = this.emptyEntry(); this.loading = false; }
    }
  }

 private entryStatus(): string {
    if (this.view === 'sentToLogistics') return 'PENDING';
    if (this.view === 'incomingStock') return 'SENT_TO_LOGISTICS';
    if (this.view === 'receivedStock') return 'RECEIVED,PROCESSING,IN_TRANSIT,DELIVERED,COMPLETED';
    if (this.view === 'stockTracking') return 'SENT_TO_LOGISTICS,RECEIVED,PROCESSING,IN_TRANSIT,DELIVERED,COMPLETED';
    return this.statusFilter;
  }

  loadEntries(): void {
    this.requestSub?.unsubscribe();
    this.loading = true;
    this.error = '';
    this.requestSub = this.api.entries({ search: this.search, status: this.entryStatus(), transferred: this.view === 'sentToLogistics' ? 'true' : '', from: this.from, to: this.to, page: this.page, limit: this.pageSize, sortBy: this.sortBy, sortOrder: this.sortOrder }).subscribe({
      next: response => { this.rows = response.data; this.total = response.pagination.total; this.totalPages = response.pagination.totalPages; this.loading = false; this.done(); },
      error: error => this.fail(error),
    });
  }

  loadDeliveries(): void {
    this.requestSub?.unsubscribe();
    this.loading = true;
    this.error = '';
    const status = this.view === 'deliveryHistory' ? 'DELIVERED,COMPLETED,FAILED' : this.statusFilter;
    this.requestSub = this.api.deliveries({ search: this.search, status, from: this.from, to: this.to, page: this.page, limit: this.pageSize }).subscribe({
      next: response => { this.deliveries = response.data; this.total = response.pagination.total; this.totalPages = response.pagination.totalPages; this.loading = false; this.done(); },
      error: error => this.fail(error),
    });
    if (this.view === 'deliveryManagement') {
      this.api.entries({ status: 'RECEIVED,PROCESSING', page: 1, limit: 100, sortBy: 'createdAt', sortOrder: 'desc' }).subscribe({ next: response => { this.eligibleStock = response.data; this.done(); }, error: error => this.fail(error) });
    }
  }

  applyFilters(): void { this.page = 1; this.isOperations || ['incomingStock', 'receivedStock', 'stockTracking'].includes(this.view) ? this.loadEntries() : this.loadDeliveries(); }
  resetFilters(): void { this.search = ''; this.statusFilter = ''; this.from = ''; this.to = ''; this.sortBy = 'createdAt'; this.sortOrder = 'desc'; this.applyFilters(); }
  movePage(amount: number): void { this.page = Math.max(1, Math.min(this.totalPages || 1, this.page + amount)); this.view === 'deliveryManagement' || this.view === 'deliveryHistory' ? this.loadDeliveries() : this.loadEntries(); }

  startNewEntry(): void {
    this.entryMode = 'create';
    this.selected = null;
    this.form = this.emptyEntry();
    this.invoiceFile = undefined;
    this.clearInvoicePreview();
    this.error = '';
  }

  private clearInvoicePreview(): void {
    if (this.invoicePreviewUrl) URL.revokeObjectURL(this.invoicePreviewUrl);
    this.invoicePreviewUrl = '';
  }

  onInvoiceSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    this.clearInvoicePreview();
    this.invoiceFile = undefined;
    if (!file) return;
    const validTypes = ['application/pdf', 'image/jpeg', 'image/png'];
    const validExtension = /\.(pdf|jpe?g|png)$/i.test(file.name);
    if (file.size > 10 * 1024 * 1024 || (!validTypes.includes(file.type) && !validExtension)) {
      this.error = 'Choose a PDF, JPG, JPEG or PNG invoice up to 10 MB.';
      return;
    }
    this.invoiceFile = file;
    this.invoicePreviewUrl = URL.createObjectURL(file);
    this.error = '';
  }

  saveEntry(): void {
    this.saving = true;
    this.error = '';
    this.notice = '';
    if (this.entryMode === 'create') {
      const body = new FormData();
      for (const [key, value] of Object.entries(this.form)) if (value !== '' && value !== null && value !== undefined) body.append(key, String(value));
      if (this.invoiceFile) body.append('invoice', this.invoiceFile);
      this.api.createEntry(body).subscribe({ next: response => { this.nextNotice = `Stock entry ${response.data.entryNumber} created.`; this.router.navigateByUrl('/operations/stock-information'); this.done(); }, error: error => this.fail(error) });
      return;
    }
    if (!this.selected) { this.saving = false; this.error = 'Select a stock entry to edit.'; return; }
    this.api.updateEntry(this.selected.id, this.form).subscribe({
      next: response => {
        if (this.invoiceFile) {
          const body = new FormData(); body.append('invoice', this.invoiceFile);
          this.api.attachInvoice(response.data.id, body).subscribe({ next: () => { this.nextNotice = 'Stock information and invoice saved.'; this.entryMode = 'create'; this.router.navigateByUrl('/operations/stock-information'); this.done(); }, error: error => this.fail(error) });
        } else {
          this.nextNotice = 'Stock information saved.'; this.entryMode = 'create'; this.router.navigateByUrl('/operations/stock-information'); this.done();
        }
      }, error: error => this.fail(error),
    });
  }

  openEntry(row: StockRecord): void {
    this.loading = true;
    this.error = '';
    this.api.entry(row.id).subscribe({ next: response => { this.selected = response.data; this.loading = false; this.done(); }, error: error => this.fail(error) });
  }

  editEntry(row: StockRecord): void {
    this.router.navigate(['/operations/stock-information', row.id, 'edit']);
  }

  private loadEntryForEdit(id: number): void {
    this.loading = true;
    this.entryMode = 'edit';
    this.api.entry(id).subscribe({
      next: response => {
        if (!['PENDING', 'REJECTED'].includes(response.data.status)) {
          this.error = 'Stock information can only be edited before Logistics accepts it.';
          this.loading = false;
          this.done();
          return;
        }
        this.selected = response.data;
        this.form = { ...this.emptyEntry(), ...response.data, invoiceDate: this.dateValue(response.data.invoiceDate), receivedDate: this.dateValue(response.data.receivedDate), unitPrice: response.data.unitPrice ?? '', totalAmount: response.data.totalAmount ?? '' };
        this.invoiceFile = undefined; this.clearInvoicePreview(); this.error = ''; this.loading = false; this.done();
      }, error: error => this.fail(error),
    });
  }

  private dateValue(value: any): string { return value ? String(value).slice(0, 10) : ''; }

  sendToLogistics(row: StockRecord): void {
    const remarks = window.prompt(`Transfer remarks for ${row.entryNumber} (optional):`);
    if (remarks === null) return;
    if (!window.confirm(`Send ${row.entryNumber} to Logistics?`)) return;
    this.saving = true;
    this.api.send(row.id, remarks.trim()).subscribe({ next: () => { this.saving = false; this.notice = `${row.entryNumber} sent to Logistics.`; this.selected = null; this.loadEntries(); this.done(); }, error: error => this.fail(error) });
  }

  acceptStock(row: StockRecord): void {
    const remarks = window.prompt(`Receiving remarks for ${row.entryNumber} (optional):`);
    if (remarks === null || !window.confirm(`Accept ${row.entryNumber}?`)) return;
    this.saving = true;
    this.api.accept(row.id, remarks.trim()).subscribe({ next: () => { this.saving = false; this.notice = `${row.entryNumber} accepted.`; this.selected = null; this.loadEntries(); this.done(); }, error: error => this.fail(error) });
  }

  canDeleteEntry(row: StockRecord): boolean { return row.status === 'PENDING' && !row['transfers']?.length; }

  deleteEntry(row: StockRecord): void {
    if (!this.canDeleteEntry(row) || !window.confirm(`Delete pending stock entry ${row.entryNumber}? This removes its invoice and entry history.`)) return;
    this.saving = true;
    this.api.deleteEntry(row.id).subscribe({ next: () => { this.saving = false; this.selected = null; this.notice = `${row.entryNumber} deleted.`; this.loadEntries(); this.done(); }, error: error => this.fail(error) });
  }

  rejectStock(row: StockRecord): void {
    const reason = window.prompt(`Rejection reason for ${row.entryNumber} (required):`);
    if (reason === null) return;
    if (reason.trim().length < 3) { this.error = 'Enter a rejection reason of at least 3 characters.'; return; }
    this.saving = true;
    this.api.reject(row.id, reason.trim()).subscribe({ next: () => { this.saving = false; this.notice = `${row.entryNumber} rejected and recorded in history.`; this.selected = null; this.loadEntries(); this.done(); }, error: error => this.fail(error) });
  }

  saveTracking(): void {
    if (!this.selected) return;
    this.saving = true;
    this.api.addTracking(this.selected.id, this.trackingForm).subscribe({ next: response => { this.selected = response.data; this.trackingForm = { status: 'PROCESSING', location: '', remarks: '' }; this.saving = false; this.notice = 'Tracking update saved.'; this.loadEntries(); this.done(); }, error: error => this.fail(error) });
  }

  editDelivery(row: StockRecord): void {
    this.deliveryEditId = row.id;
    this.deliveryForm = { ...row, stockEntryId: row.stockEntryId, deliveryDate: this.dateValue(row.deliveryDate) };
    this.error = '';
  }

  openDelivery(row: StockRecord): void {
    this.loading = true;
    this.api.delivery(row.id).subscribe({ next: response => { this.selectedDelivery = response.data; this.loading = false; this.done(); }, error: error => this.fail(error) });
  }

  saveDelivery(): void {
    this.saving = true;
    this.error = '';
    const body: Record<string, any> = { ...this.deliveryForm };
    if (!this.deliveryEditId) body['stockEntryId'] = Number(body['stockEntryId']);
    else delete body['stockEntryId'];
    const request = this.deliveryEditId ? this.api.updateDelivery(this.deliveryEditId, body) : this.api.createDelivery(body);
    request.subscribe({ next: () => { this.saving = false; this.deliveryEditId = null; this.deliveryForm = this.emptyDelivery(); this.notice = 'Delivery record saved.'; this.loadDeliveries(); this.done(); }, error: error => this.fail(error) });
  }

  cancelDeliveryEdit(): void { this.deliveryEditId = null; this.deliveryForm = this.emptyDelivery(); }

  nextDeliveryStatus(row: StockRecord): string | null {
    const next: Record<string, string> = { PENDING: 'ASSIGNED', ASSIGNED: 'IN_TRANSIT', IN_TRANSIT: 'DELIVERED', DELIVERED: 'COMPLETED', FAILED: 'ASSIGNED' };
    return next[row.status] || null;
  }

  advanceDelivery(row: StockRecord): void {
    const status = this.nextDeliveryStatus(row);
    if (!status) return;
    const confirmText = `${status === 'DELIVERED' ? 'Mark' : 'Change'} ${row.deliveryNumber} ${status.toLowerCase().replace('_', ' ')}?`;
    if (!window.confirm(confirmText)) return;
    this.saving = true;
    this.api.updateDelivery(row.id, { status }).subscribe({ next: () => { this.saving = false; this.notice = `Delivery ${row.deliveryNumber} updated to ${status}.`; this.loadDeliveries(); this.done(); }, error: error => this.fail(error) });
  }

  viewInvoice(row: StockRecord): void { this.fetchInvoice(row, false); }
  downloadInvoice(row: StockRecord): void { this.fetchInvoice(row, true); }

  private fetchInvoice(row: StockRecord, download: boolean): void {
    this.api.invoice(row.id).subscribe({
      next: blob => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener';
        if (download) link.download = row['invoiceDocument']?.fileName || `${row.entryNumber}-invoice`;
        document.body.appendChild(link); link.click(); link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      }, error: error => this.fail(error),
    });
  }

  rowActionLabel(status: string): string { return ({ PENDING: 'Send to Logistics', REJECTED: 'Edit and resubmit', SENT_TO_LOGISTICS: 'Awaiting Logistics', RECEIVED: 'Received', PROCESSING: 'Processing', IN_TRANSIT: 'In transit', DELIVERED: 'Delivered', COMPLETED: 'Completed' } as Record<string, string>)[status] || status; }
  actorName(actor: any): string { return actor?.name || actor?.empcode || 'User'; }
  activityLabel(activity: any): string { return activity?.action?.replaceAll('_', ' ').toLowerCase() || 'Activity'; }
  trackingOptions(): string[] { return this.selected?.['status'] === 'RECEIVED' ? ['PROCESSING'] : this.selected?.['status'] === 'PROCESSING' ? ['PROCESSING', 'IN_TRANSIT'] : []; }
  overviewCount(status: string): number { return this.dashboard?.['stockOverview']?.find((row: any) => row.status === status)?.count || 0; }
  deliveryActivities(): any[] { return this.selectedDelivery?.['stockEntry']?.['activities']?.filter((item: any) => item.action?.startsWith('DELIVERY_')) || []; }
}
