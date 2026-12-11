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

// Track the previously selected startup.
private lastStartupId: number | null = null;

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

return Math.max(
  0,
  raised - this.currentBid + (this.bidAmount || 0)
);

}

adjustBid(change: number): void {
if (!this.biddingLive || this.isSubmitting) return;

this.bidAmount = Math.max(
  1,
  (this.bidAmount || 0) + change
);

}

ngOnInit(): void {

// Load cached investor profile.
const cached = localStorage.getItem('investor');

if (cached) {
  try {
    this.investor = JSON.parse(cached);
  } catch {
    localStorage.removeItem('investor');
  }
}

// Fetch authenticated investor profile.
this.api.getInvestorProfile().subscribe({
  next: profile => {
    this.investor = profile;
    localStorage.setItem(
      'investor',
      JSON.stringify(profile)
    );
  },
  error: error => {
    console.error(
      'Investor profile loading failed:',
      error
    );
  }
});

// Continuously check event configuration.
this.subscription.add(
  interval(environment.refreshInterval)
    .pipe(
      startWith(0),
      switchMap(() => this.api.getPortalControl())
    )
    .subscribe({
      next: portal => {
        this.portal = portal;

        const startupId = portal.current_startup
          ? Number(portal.current_startup)
          : null;

        // No startup selected.
        if (startupId === null) {
          this.currentStartup = null;
          this.lastStartupId = null;
          this.currentBid = 0;
          this.bidAmount = null;
          return;
        }

        // Only reload when the active startup changes.
        if (startupId !== this.lastStartupId) {
          this.lastStartupId = startupId;
          this.loadStartup(startupId);
        }
      },
      error: error => {
        console.error(
          'Portal refresh failed:',
          error
        );
      }
    })
);

}

// Load the startup selected by the administrator.
private loadStartup(id: number): void {

this.currentStartup = null;
this.currentBid = 0;
this.bidAmount = null;

this.api.getSelectedStartup().subscribe({
  next: rows => {

    const selectedStartup = rows.find(
      startup => Number(startup.id) === Number(id)
    );

    if (!selectedStartup) {
      console.error(
        'Selected startup not found:',
        id
      );

      this.currentStartup = null;
      return;
    }

    this.currentStartup = selectedStartup;

    // Load this investor's existing bid for this startup.
    this.loadOwnFunding();
  },

  error: error => {
    console.error(
      'Startup lookup failed:',
      error
    );
  }
});

}

// Load existing funding commitment.
private loadOwnFunding(): void {

this.api.getOwnFunding().subscribe({
  next: result => {

    if (result.success && result.has_bid) {
      this.currentBid = result.bid || 0;
      this.bidAmount = this.currentBid;
    } else {
      this.currentBid = 0;
      this.bidAmount = null;
    }

  },

  error: error => {
    console.error(
      'Funding lookup failed:',
      error
    );
  }
});

}

// Resolve profile image URLs.
getProfileImageUrl(image?: string | null): string {
if (!image) return '';

if (/^https?:\/\//i.test(image)) {
  return image;
}

const backendOrigin = new URL(
  environment.apiUrl
).origin;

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

onSubmitBid(): void {

if (
  !this.currentStartup ||
  !this.biddingLive ||
  this.bidAmount === null ||
  this.bidAmount < 1 ||
  (
    this.currentBid > 0 &&
    this.bidAmount === this.currentBid
  )
) {
  return;
}

this.isSubmitting = true;

this.api.submitBid(
  this.currentStartup.id,
  this.bidAmount
).subscribe({

  next: response => {

    this.currentBid = this.bidAmount || 0;

    if (this.currentStartup) {
      this.currentStartup.total_bid =
        response.total_bid;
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

  error: error => {

    this.isSubmitting = false;

    Swal.fire({
      icon: 'error',
      title: 'BID NOT ACCEPTED',
      text: error?.error?.message ||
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

ngOnDestroy(): void {
this.subscription.unsubscribe();
}

logout(): void {

localStorage.removeItem('ttmm_access');
localStorage.removeItem('ttmm_refresh');
localStorage.removeItem('investor');

this.router.navigate(['/login']);

}

constructor(
private api: ApiService,
private router: Router
) {}
}