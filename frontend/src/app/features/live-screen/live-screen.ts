import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { interval, Subscription, startWith, switchMap } from 'rxjs';

import { ApiService } from '../../core/services/api.service';
import { Startup } from '../../core/models/startup.model';
import { environment } from '../../../environments/environment';

interface ScreenInvestor {
  name: string;
  amount: number;
  image: string | null;
}

type StartupWithTarget = Startup & {
  target_amount?: number;
};

@Component({
  selector: 'app-live-screen',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './live-screen.html',
  styleUrl: './live-screen.css'
})
export class LiveScreen implements OnInit, OnDestroy {

  startup: StartupWithTarget | null = null;
  investors: ScreenInvestor[] = [];

  totalFunding = 0;
  targetFunding = 35;

  milestoneFlash = false;
  hasExpandedScale = false;

  private milestoneFlashTimeout?: ReturnType<typeof setTimeout>;
  private targetExpansionTimeout?: ReturnType<typeof setTimeout>;

  private pollingSubscription?: Subscription;

  private currentStartupId: number | null = null;
  private hasLoadedInitialFunding = false;

  constructor(private api: ApiService) {}

  get progress(): number {
    const maxScale = this.hasExpandedScale
      ? this.targetFunding * 2
      : this.targetFunding;

    if (maxScale <= 0) return 0;

    return Math.min(100, (this.totalFunding / maxScale) * 100);
  }

  get targetReached(): boolean {
    return this.totalFunding >= this.targetFunding;
  }

  getStartupImageUrl(image: string): string {
    if (image.startsWith('http')) return image;

    const baseUrl = environment.apiUrl.replace(/\/ttmm26\/?$/, '/');
    return new URL(image, baseUrl).toString();
  }

  private resetTargetAnimation(): void {
    this.hasExpandedScale = false;
    this.milestoneFlash = false;

    if (this.targetExpansionTimeout) {
      clearTimeout(this.targetExpansionTimeout);
      this.targetExpansionTimeout = undefined;
    }

    if (this.milestoneFlashTimeout) {
      clearTimeout(this.milestoneFlashTimeout);
      this.milestoneFlashTimeout = undefined;
    }
  }

  private triggerMilestoneFlash(): void {
    this.milestoneFlash = false;

    setTimeout(() => {
      this.milestoneFlash = true;

      this.milestoneFlashTimeout = setTimeout(() => {
        this.milestoneFlash = false;
      }, 1600);

    }, 30);
  }

  // Called ONLY when a new bid crosses the target.
  private celebrateTargetReached(): void {

    if (this.targetExpansionTimeout || this.hasExpandedScale) {
      return;
    }

    this.triggerMilestoneFlash();

    // Keep the bar completely full for 2 seconds.
    this.targetExpansionTimeout = setTimeout(() => {

      // Now expand the scale from target to double target.
      this.hasExpandedScale = true;

      this.targetExpansionTimeout = undefined;

    }, 2000);
  }

  ngOnInit(): void {

    this.pollingSubscription = interval(3000)
      .pipe(
        startWith(0),
        switchMap(() => this.api.getPortalControl())
      )
      .subscribe({

        next: portal => {

          const startupId = Number(portal.current_startup);

          if (!startupId) {
            this.startup = null;
            this.investors = [];
            this.totalFunding = 0;
            this.targetFunding = 35;

            this.currentStartupId = null;
            this.hasLoadedInitialFunding = false;

            this.resetTargetAnimation();
            return;
          }

          if (this.currentStartupId !== startupId) {
            this.currentStartupId = startupId;

            this.startup = null;
            this.investors = [];

            this.totalFunding = 0;
            this.targetFunding = 35;

            this.hasLoadedInitialFunding = false;

            this.resetTargetAnimation();
          }

          this.api.getStartups().subscribe({

            next: startups => {

              const selectedStartup = startups.find(
                s => Number(s.id) === startupId
              ) as StartupWithTarget | undefined;

              this.startup = selectedStartup || null;

              if (!this.startup) return;

              this.targetFunding =
                Number(this.startup.target_amount) || 35;

              this.api.getStartupLeaderboard(startupId).subscribe({

                next: leaderboard => {

                  this.investors = (leaderboard.investors || []).map(investor => ({
                    name: investor.investor_name,
                    amount: Number(investor.bid_amount) || 0,
                    image: investor.image || null
                  }));

                  const newFunding =
                    Number(leaderboard.total_bid) || 0;

                  // Initial load: display the current amount,
                  // but DO NOT trigger the expansion animation.
                  if (!this.hasLoadedInitialFunding) {
                    this.totalFunding = newFunding;
                    this.hasLoadedInitialFunding = true;
                      // If the screen loads with funding already at or above
                      // the target, start the same 2-second celebration.
                      if (newFunding >= this.targetFunding) {
                      this.celebrateTargetReached();
  }
                    return;
                  }

const previousFunding = this.totalFunding;

this.totalFunding = newFunding;

// CASE 1: Bid increases and crosses the target.
if (
  previousFunding < this.targetFunding &&
  newFunding >= this.targetFunding
) {
  this.celebrateTargetReached();
}

// CASE 2: Bid decreases below the target.
if (
  previousFunding >= this.targetFunding &&
  newFunding < this.targetFunding
) {
  this.resetTargetAnimation();
}

// CASE 3: Bid decreases below target while
// the 2-second celebration timer is running.
if (
  previousFunding < this.targetFunding &&
  newFunding < this.targetFunding &&
  this.targetExpansionTimeout
) {
  this.resetTargetAnimation();
}
                },

                error: error => {
                  console.error('Leaderboard loading failed:', error);
                }

              });

            },

            error: error => {
              console.error('Startup loading failed:', error);
            }

          });

        },

        error: error => {
          console.error('Portal loading failed:', error);
        }

      });
  }

  ngOnDestroy(): void {
    this.pollingSubscription?.unsubscribe();

    if (this.milestoneFlashTimeout) {
      clearTimeout(this.milestoneFlashTimeout);
    }

    if (this.targetExpansionTimeout) {
      clearTimeout(this.targetExpansionTimeout);
    }
  }
}