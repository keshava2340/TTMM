import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { interval, Subscription } from 'rxjs';
import { switchMap, startWith } from 'rxjs/operators';
import Swal from 'sweetalert2';

import { ApiService } from '../../core/services/api.service';
import { PortalControl } from '../../core/models/bidding.model';
import { Startup } from '../../core/models/startup.model';
import { Investor } from '../../core/models/investor.model';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-investor',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './investor.html',
  styleUrl: './investor.css'
})
export class InvestorComponent implements OnInit, OnDestroy {

  investor: Investor | null = null;
  profileImageFailed = false;
  portal: PortalControl | null = null;
  currentStartup: Startup | null = null;

  bidAmount: number | null = null;
  currentBid = 0;
  isSubmitting = false;

  private subscription = new Subscription();

  constructor(
    private api: ApiService,
    private router: Router
  ) {}

  get biddingLive(): boolean {
    return !!this.portal &&
      this.portal.current_scene === 1 &&
      this.portal.allow_bids &&
      !!this.currentStartup;
  }

  get progress(): number {
    return this.portal?.required_bidding_amount
      ? Math.min(
          100,
          (this.currentStartup?.total_bid || 0) /
          this.portal.required_bidding_amount * 100
        )
      : 0;
  }

  get projectedTotal(): number {
    const raised = this.currentStartup?.total_bid || 0;
    return Math.max(0, raised - this.currentBid + (this.bidAmount || 0));
  }

  adjustBid(change: number): void {
    if (!this.biddingLive || this.isSubmitting) return;
    this.bidAmount = Math.max(1, (this.bidAmount || 0) + change);
  }

  ngOnInit(): void {

    // Load cached profile immediately while the API request is running.
    const cached = localStorage.getItem('investor');

    if (cached) {
      try {
        this.investor = JSON.parse(cached);
      } catch {
        localStorage.removeItem('investor');
      }
    }

    // Fetch the actual profile belonging to the authenticated user.
    this.api.getInvestorProfile().subscribe({
      next: profile => {
        this.investor = profile;
        localStorage.setItem('investor', JSON.stringify(profile));
      },
      error: error => {
        console.error('Investor profile loading failed:', error);
      }
    });

    // Refresh portal information.
    this.subscription.add(
      interval(environment.refreshInterval)
        .pipe(
          startWith(0),
          switchMap(() => this.api.getPortalControl())
        )
        .subscribe({
          next: p => {
            this.portal = p;

            if (p.current_startup) {
              this.loadStartup(p.current_startup);
            } else {
              this.currentStartup = null;
            }
          },
          error: e => console.error('Portal refresh failed', e)
        })
    );

    // Load investor's existing funding commitment.
    this.api.getOwnFunding().subscribe({
      next: r => {
        if (r.success && r.has_bid) {
          this.currentBid = r.bid || 0;
          if (this.bidAmount === null) {
            this.bidAmount = this.currentBid;
          }
        }
      },
      error: e => console.error('Funding lookup failed', e)
    });
  }

  // Resolve relative Django media paths as well as absolute image URLs.
  getProfileImageUrl(image?: string | null): string {
    if (!image) return '';

    if (/^https?:\/\//i.test(image)) {
      return image;
    }

    const backendOrigin = new URL(environment.apiUrl).origin;

    return image.startsWith('/')
      ? `${backendOrigin}${image}`
      : `${backendOrigin}/${image}`;
  }
onProfileImageError(): void {
  this.profileImageFailed = true;
  console.error(
    'Failed to load investor profile image:',
    this.investor?.image
  );
}

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  private loadStartup(id: number): void {
    this.api.getStartups().subscribe({
      next: rows => {
        this.currentStartup = rows.find(s => s.id === id) || null;
      },
      error: e => console.error('Startup lookup failed', e)
    });
  }

  onSubmitBid(): void {

    if (
      !this.currentStartup ||
      !this.biddingLive ||
      this.bidAmount === null ||
      this.bidAmount < 1 ||
      (this.currentBid > 0 && this.bidAmount === this.currentBid)
    ) return;

    this.isSubmitting = true;

    this.api.submitBid(this.currentStartup.id, this.bidAmount).subscribe({

      next: r => {

        this.currentBid = this.bidAmount || 0;

        if (this.currentStartup) {
          this.currentStartup.total_bid = r.total_bid;
        }

        this.bidAmount = this.currentBid;
        this.isSubmitting = false;

        Swal.fire({
          icon: 'success',
          title: 'BID UPDATED',
          text: 'Your funding commitment has been recorded.',
          background: '#171511',
          color: '#F5F0E6',
          iconColor: '#D9A441',
          timer: 2200,
          timerProgressBar: true,
          showConfirmButton: false,
          customClass: {
            popup: 'ecell-popup',
            title: 'ecell-popup-title',
            htmlContainer: 'ecell-popup-text',
            icon: 'ecell-popup-icon',
            timerProgressBar: 'ecell-popup-progress'
          }
        });
      },

      error: e => {

        this.isSubmitting = false;

        Swal.fire({
          icon: 'error',
          title: 'BID NOT ACCEPTED',
          text: e?.error?.message ||
            'The bidding server could not accept this amount. Please refresh and try again.',
          background: '#171511',
          color: '#F5F0E6',
          iconColor: '#D9A441',
          confirmButtonText: 'TRY AGAIN',
          buttonsStyling: false,
          customClass: {
            popup: 'ecell-popup',
            title: 'ecell-popup-title',
            htmlContainer: 'ecell-popup-text',
            confirmButton: 'ecell-popup-button'
          }
        });
      }

    });
  }

  
  logout(): void {
    localStorage.removeItem('ttmm_access');
    localStorage.removeItem('ttmm_refresh');
    localStorage.removeItem('investor');

    this.router.navigate(['/login']);
  }
}
