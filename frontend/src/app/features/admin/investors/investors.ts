import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';

@Component({
  selector: 'app-admin-investors',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './investors.html',
  styleUrl: './investors.css'
})
export class InvestorsComponent implements OnInit {

  investors: any[] = [];
  search = '';
  loading = false;
  error = '';

  showForm = false;
  editingInvestor: any = null;

  form = {
    name: '',
    username: '',
    password: '',
    image: null as File | null
  };

  constructor(private adminService: AdminService) {}

  ngOnInit(): void {
    this.loadInvestors();
  }

  loadInvestors(): void {
    this.loading = true;

    this.adminService.getInvestors().subscribe({
      next: data => {
        this.investors = data;
        this.loading = false;
      },
      error: () => {
        this.error = 'Unable to load investors.';
        this.loading = false;
      }
    });
  }

  get filteredInvestors(): any[] {
    const query = this.search.toLowerCase();

    return this.investors.filter(investor =>
      investor.name.toLowerCase().includes(query) ||
      investor.username.toLowerCase().includes(query)
    );
  }

  openAddForm(): void {
    this.editingInvestor = null;
    this.form = {
      name: '',
      username: '',
      password: '',
      image: null
    };
    this.showForm = true;
  }

  openEditForm(investor: any): void {
    this.editingInvestor = investor;
    this.form = {
      name: investor.name,
      username: investor.username,
      password: '',
      image: null
    };
    this.showForm = true;
  }

  selectImage(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.form.image = input.files?.[0] || null;
  }

  saveInvestor(): void {
    const data = new FormData();

    data.append('name', this.form.name);

    if (this.form.image) {
      data.append('image', this.form.image);
    }

    if (this.editingInvestor) {
      this.adminService.updateInvestor(
        this.editingInvestor.id,
        data
      ).subscribe({
        next: () => {
          this.showForm = false;
          this.loadInvestors();
        },
        error: () => this.error = 'Unable to update investor.'
      });
    } else {
      data.append('username', this.form.username);
      data.append('password', this.form.password);

      this.adminService.addInvestor(data).subscribe({
        next: () => {
          this.showForm = false;
          this.loadInvestors();
        },
        error: () => this.error = 'Unable to add investor.'
      });
    }
  }

  deactivateInvestor(investor: any): void {
    const confirmed = confirm(
      `Deactivate ${investor.name}?`
    );

    if (!confirmed) return;

    this.adminService.deleteInvestor(investor.id).subscribe({
      next: () => this.loadInvestors(),
      error: err => {
        this.error = err.error?.error || 'Unable to deactivate investor.';
      }
    });
  }
}