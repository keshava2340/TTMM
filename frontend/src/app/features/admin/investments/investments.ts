import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';

@Component({
  selector: 'app-admin-investments',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './investments.html',
  styleUrl: './investments.css'
})
export class InvestmentsComponent implements OnInit {

  investments: any[] = [];
  search = '';
  selectedDay = 'ALL';
  selectedStartup = 'ALL';

  loading = false;
  error = '';

  constructor(private adminService: AdminService) {}

  ngOnInit(): void {
    this.loadInvestments();
  }

  loadInvestments(): void {
    this.loading = true;
    this.error = '';

    this.adminService.getInvestments().subscribe({
      next: data => {
        this.investments = data;
        this.loading = false;
      },
      error: err => {
        console.error(err);
        this.error = 'Unable to load investments.';
        this.loading = false;
      }
    });
  }

  get startups(): string[] {
    return [...new Set(
      this.investments.map(item => item.startup_name)
        .filter(Boolean)
    )];
  }

  get filteredInvestments(): any[] {
    const query = this.search.toLowerCase();

    return this.investments.filter(item => {
      const matchesSearch =
        (item.investor_name || '').toLowerCase().includes(query) ||
        (item.startup_name || '').toLowerCase().includes(query);

      const matchesDay =
        this.selectedDay === 'ALL' ||
        String(item.day) === this.selectedDay;

      const matchesStartup =
        this.selectedStartup === 'ALL' ||
        item.startup_name === this.selectedStartup;

      return matchesSearch && matchesDay && matchesStartup;
    });
  }

  get totalFunding(): number {
    return this.filteredInvestments.reduce(
      (total, item) => total + Number(item.amount || item.funding || 0),
      0
    );
  }

  get investorCount(): number {
    return new Set(
      this.filteredInvestments.map(item => item.investor_id)
    ).size;
  }

  get startupCount(): number {
    return new Set(
      this.filteredInvestments.map(item => item.startup_id)
    ).size;
  }
}