import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';

@Component({
  selector: 'app-admin-reports',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './reports.html',
  styleUrl: './reports.css'
})
export class ReportsComponent implements OnInit {

  startups: any[] = [];
  investments: any[] = [];

  loading = false;
  error = '';

  search = '';
  selectedDay = 'ALL';

  constructor(private adminService: AdminService) {}

  ngOnInit(): void {
    this.loadReports();
  }

  loadReports(): void {
    this.loading = true;
    this.error = '';

    let startupsLoaded = false;
    let investmentsLoaded = false;

    this.adminService.getStartups().subscribe({
      next: data => {
        this.startups = data;
        startupsLoaded = true;
        this.checkLoading(startupsLoaded, investmentsLoaded);
      },
      error: err => {
        console.error(err);
        this.error = 'Unable to load startup reports.';
        this.loading = false;
      }
    });

    this.adminService.getInvestments().subscribe({
      next: data => {
        this.investments = data;
        investmentsLoaded = true;
        this.checkLoading(startupsLoaded, investmentsLoaded);
      },
      error: err => {
        console.error(err);
        this.error = 'Unable to load investment reports.';
        this.loading = false;
      }
    });
  }

  private checkLoading(
    startupsLoaded: boolean,
    investmentsLoaded: boolean
  ): void {
    if (startupsLoaded && investmentsLoaded) {
      this.loading = false;
    }
  }

  get filteredStartups(): any[] {
    const query = this.search.toLowerCase();

    return this.startups.filter(startup => {
      const matchesSearch =
        (startup.name || '').toLowerCase().includes(query);

      const matchesDay =
        this.selectedDay === 'ALL' ||
        String(startup.day) === this.selectedDay;

      return matchesSearch && matchesDay;
    });
  }

  get totalFunding(): number {
    return this.startups.reduce(
      (total, startup) =>
        total + Number(startup.total_bid || 0),
      0
    );
  }

  get totalInvestors(): number {
    return new Set(
      this.investments.map(item => item.investor_id)
    ).size;
  }

  get totalStartups(): number {
    return this.startups.length;
  }

  get totalTransactions(): number {
    return this.investments.length;
  }

  get day1Funding(): number {
    return this.startups
      .filter(startup => Number(startup.day) === 1)
      .reduce(
        (total, startup) =>
          total + Number(startup.total_bid || 0),
        0
      );
  }

  get day2Funding(): number {
    return this.startups
      .filter(startup => Number(startup.day) === 2)
      .reduce(
        (total, startup) =>
          total + Number(startup.total_bid || 0),
        0
      );
  }

  getFundingPercentage(startup: any): number {
    const target = Number(startup.target_amount || 0);
    const funding = Number(startup.total_bid || 0);

    if (target <= 0) return 0;

    return Math.min(100, (funding / target) * 100);
  }

  downloadReport(startupId: number, startupName: string): void {
    this.adminService.downloadStartupReport(startupId).subscribe({
      next: blob => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');

        link.href = url;
        link.download = `${startupName.replace(/\s+/g, '_')}_report.csv`;

        link.click();

        window.URL.revokeObjectURL(url);
      },
      error: err => {
        console.error(err);
        this.error = 'Unable to download report.';
      }
    });
  }

  getStartupFunding(startupId: number): number {
    const startup = this.startups.find(
      item => item.id === startupId
    );

    return Number(startup?.total_bid || 0);
  }
}