import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import Swal from 'sweetalert2';
import { ApiService } from '../../../core/services/api.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-login',
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class LoginComponent implements OnInit {
  username = '';
  investorName = '';
  password = '';
  isLoading = false;
  isLoadingDemoUsers = false;
  demoLoginUnavailable = false;
  demoInvestors: { username: string; name: string }[] = [];
  selectedDemoUsername = '';
  showDemoSuggestions = false;
  showAllDemoInvestors = false;
  showPassword = false;
  readonly isLocalDemoLogin = environment.localDemoLoginEnabled;

  get filteredDemoInvestors(): { username: string; name: string }[] {
    if (this.showAllDemoInvestors) return this.demoInvestors;

    const query = this.investorName.trim().toLowerCase();
    return this.demoInvestors.filter(investor =>
      investor.name.toLowerCase().includes(query)
    );
  }

  onInvestorNameChange(name: string): void {
    this.selectedDemoUsername = '';
    this.showAllDemoInvestors = false;
    this.username = this.isLocalDemoLogin ? '' : name.trim();
  }

  selectDemoInvestor(investor: { username: string; name: string }): void {
    this.investorName = investor.name;
    this.username = investor.username;
    this.selectedDemoUsername = investor.username;
    this.showDemoSuggestions = false;
    this.showAllDemoInvestors = false;
  }

  closeDemoSuggestions(): void {
    this.showDemoSuggestions = false;
    this.showAllDemoInvestors = false;
  }

  toggleDemoSuggestions(): void {
    this.showDemoSuggestions = !this.showDemoSuggestions;
    this.showAllDemoInvestors = this.showDemoSuggestions;
  }

  constructor(private api: ApiService, private router: Router) {}

  ngOnInit(): void {
    if (!this.isLocalDemoLogin) return;

    this.isLoadingDemoUsers = true;
    this.api.getLocalInvestorOptions().subscribe({
      next: (response) => {
        this.demoInvestors = response;
        this.isLoadingDemoUsers = false;
      },
      error: () => {
        this.demoLoginUnavailable = true;
        this.isLoadingDemoUsers = false;
      }
    });
  }

  onLogin() {
    const username = this.isLocalDemoLogin
      ? this.selectedDemoUsername
      : this.username.trim();
    if (
      !username ||
      (!this.isLocalDemoLogin && !this.password)
    ) return;

    this.isLoading = true;

    const loginRequest = this.isLocalDemoLogin
      ? this.api.loginLocalInvestor(username)
      : this.api.login(username, this.password);

    loginRequest.subscribe({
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

            if (!this.isLocalDemoLogin) this.username = '';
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

        if (!this.isLocalDemoLogin) this.username = '';
        this.password = '';

        Swal.fire({
          icon: 'error',
          title: 'Sign in failed',
          text: error?.status === 401
            ? this.isLocalDemoLogin
              ? 'That investor account is unavailable. Refresh the investor list and try again.'
              : 'Check your username and password.'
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
