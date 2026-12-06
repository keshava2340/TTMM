import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import Swal from 'sweetalert2';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-login',
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class LoginComponent {
  username = '';
  password = '';
  isLoading = false;
  showPassword = false;

  constructor(private api: ApiService, private router: Router) {}

  onLogin() {
    if (!this.username.trim() || !this.password) return;

    this.isLoading = true;

    this.api.login(this.username.trim(), this.password).subscribe({
      next: (tokens) => {
        localStorage.setItem('ttmm_access', tokens.access);
        localStorage.setItem('ttmm_refresh', tokens.refresh);

        this.api.getInvestorProfile().subscribe({
          next: (profile) => {
            localStorage.setItem('investor', JSON.stringify(profile));
            this.router.navigate(['/investor']);
          },
          error: () => {
            localStorage.removeItem('ttmm_access');
            localStorage.removeItem('ttmm_refresh');
            this.isLoading = false;

            this.username = '';
            this.password = '';

            Swal.fire({
              icon: 'error',
              title: 'Investor profile unavailable',
              text: 'Your account is authenticated, but no investor profile was returned. Please contact the TTMM team.',
              customClass: {
                popup: 'ttmm-alert-popup',
                title: 'ttmm-alert-title',
                htmlContainer: 'ttmm-alert-text',
                confirmButton: 'ttmm-alert-button'
              },
              buttonsStyling: false
            });
          }
        });
      },

      error: (error) => {
        this.isLoading = false;

        // Clear both input fields after failed login
        this.username = '';
        this.password = '';

Swal.fire({
  icon: 'error',
  title: 'Sign in failed',
  text: error?.status === 401
    ? 'Check your username and password.'
    : 'The server could not complete sign in. Please try again.',
  background: '#211d18',
  color: '#f4eee4',
  confirmButtonText: 'TRY AGAIN',
  customClass: {
    popup: 'ttmm-alert-popup',
    title: 'ttmm-alert-title',
    htmlContainer: 'ttmm-alert-text',
    confirmButton: 'ttmm-alert-button'
  },
  buttonsStyling: false
});
      }
    });
  }
}