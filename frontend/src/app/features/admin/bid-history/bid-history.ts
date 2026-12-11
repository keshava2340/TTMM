import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';

@Component({
  selector: 'app-bid-history',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './bid-history.html',
  styleUrl: './bid-history.css'
})
export class BidHistoryComponent implements OnInit {

  investments: any[] = [];
  loading = false;
  error = '';

  search = '';
  selectedDay = 'ALL';
  sortOrder = 'NEWEST';

  constructor(private adminService: AdminService) {}

  ngOnInit(): void {
    this.loadHistory();
  }

  loadHistory(): void {
    this.loading = true;
    this.error = '';

    this.adminService.getInvestments().subscribe({
      next: (data: any[]) => {
        this.investments = data || [];
        this.loading = false;
      },
      error: (err) => {
        console.error('Bid history error:', err);
        this.error = 'Unable to load bid history.';
        this.loading = false;
      }
    });
  }

  get filteredInvestments(): any[] {
    const query = this.search.toLowerCase();

    const filtered = this.investments.filter(item => {
      const investor = this.getInvestorName(item).toLowerCase();
      const startup = this.getStartupName(item).toLowerCase();

      const matchesSearch =
        investor.includes(query) || startup.includes(query);

      const matchesDay =
        this.selectedDay === 'ALL' ||
        String(item.day) === this.selectedDay;

      return matchesSearch && matchesDay;
    });

    return filtered.sort((a, b) => {
      if (this.sortOrder === 'HIGHEST') {
        return this.getAmount(b) - this.getAmount(a);
      }

      if (this.sortOrder === 'LOWEST') {
        return this.getAmount(a) - this.getAmount(b);
      }

      return this.getDate(b).getTime() - this.getDate(a).getTime();
    });
  }

  getInvestorName(item: any): string {
    return item.investor_name ||
      item.investor?.name ||
      item.name ||
      'Unknown Investor';
  }

  getStartupName(item: any): string {
    return item.startup_name ||
      item.startup?.name ||
      'Unknown Startup';
  }

  getAmount(item: any): number {
    return Number(item.amount ?? item.funding ?? 0);
  }

  getDate(item: any): Date {
    const value =
      item.created_at ||
      item.timestamp ||
      item.date ||
      item.created;

    if (!value) return new Date(0);

    const date = new Date(value);

    return isNaN(date.getTime()) ? new Date(0) : date;
  }

  get totalFunding(): number {
    return this.investments.reduce(
      (total, item) => total + this.getAmount(item),
      0
    );
  }

  get totalBids(): number {
    return this.investments.length;
  }

  get averageBid(): number {
    return this.totalBids
      ? this.totalFunding / this.totalBids
      : 0;
  }

  get uniqueInvestors(): number {
    return new Set(
      this.investments.map(item =>
        item.investor_id ?? this.getInvestorName(item)
      )
    ).size;
  }

  exportCSV(): void {
    const rows = this.filteredInvestments;

    const headers = [
      'Investor',
      'Startup',
      'Amount',
      'Day',
      'Date'
    ];

    const csvRows = rows.map(item => [
      this.getInvestorName(item),
      this.getStartupName(item),
      this.getAmount(item),
      item.day ?? '',
      this.getDate(item).getTime() === 0
        ? ''
        : this.getDate(item).toLocaleString()
    ]);

    const csv = [
      headers,
      ...csvRows
    ].map(row =>
      row.map(value =>
        `"${String(value).replace(/"/g, '""')}"`
      ).join(',')
    ).join('\n');

    const blob = new Blob([csv], {
      type: 'text/csv;charset=utf-8;'
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = 'TTMM_Bid_History.csv';
    link.click();

    URL.revokeObjectURL(url);
  }
}