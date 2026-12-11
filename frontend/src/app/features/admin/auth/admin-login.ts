import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { ApiService } from '../../../core/services/api.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-admin-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-login.html',
  styleUrl: './admin-login.css'
})
export class AdminLoginComponent {

  username = '';
  password = '';
  loading = false;
  error = '';

  constructor(
    private api: ApiService,
    private http: HttpClient,
    private router: Router
  ) {}

  login(): void {
    if (!this.username || !this.password) {
      this.error = 'Enter your username and password.';
      return;
    }

    this.loading = true;
    this.error = '';

    this.api.login(this.username, this.password).subscribe({
      next: (response) => {

        const headers = new HttpHeaders({
          Authorization: `Bearer ${response.access}`
        });

        // Verify administrator privileges with Django.
        this.http.get(
          `${environment.apiUrl}admin/dashboard`,
          { headers }
        ).subscribe({
          next: () => {
            localStorage.setItem('ttmm_access', response.access);
            localStorage.setItem('ttmm_refresh', response.refresh);

            this.loading = false;
            this.router.navigate(['/admin']);
          },
          error: () => {
            this.loading = false;
            this.error = 'This account does not have administrator privileges.';
          }
        });
      },

      error: () => {
        this.loading = false;
        this.error = 'Invalid username or password.';
      }
    });
  }
}