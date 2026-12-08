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

@Component({
  selector: 'app-live-screen',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './live-screen.html',
  styleUrl: './live-screen.css'
})
export class LiveScreen implements OnInit, OnDestroy {

  startup: Startup | null = null;
  investors: ScreenInvestor[] = [];

  totalFunding = 0;
  targetFunding = 70;

  private pollingSubscription?: Subscription;

  constructor(private api: ApiService) {}

  get progress(): number {
    return Math.min(
      100,
      Math.max(0, (this.totalFunding / this.targetFunding) * 100)
    );
  }

  get remainingFunding(): number {
    return Math.max(0, this.targetFunding - this.totalFunding);
  }

  get targetReached(): boolean {
    return this.totalFunding >= 35;
  }

  getStartupImageUrl(image: string): string {
    if (image.startsWith('http')) {
      return image;
    }

    const baseUrl = environment.apiUrl.replace(/\/ttmm26\/?$/, '/');
    return new URL(image, baseUrl).toString();
  }

  ngOnInit(): void {
    this.pollingSubscription = interval(3000)
      .pipe(
        startWith(0),
        switchMap(() => this.api.getPortalControl())
      )
      .subscribe({
        next: portal => {
          this.targetFunding = 70;

          const startupId = Number(portal.current_startup);

          if (!startupId) {
            this.startup = null;
            this.investors = [];
            this.totalFunding = 0;
            return;
          }

          this.api.getStartups().subscribe({
            next: startups => {
              this.startup =
                startups.find(s => s.id === startupId) || null;

              if (!this.startup) {
                this.investors = [];
                this.totalFunding = 0;
                return;
              }

              this.api.getStartupLeaderboard(startupId).subscribe({
                next: leaderboard => {
                  console.log('LEADERBOARD:', leaderboard);

                  this.investors = leaderboard.investors.map(investor => ({
                    name: investor.investor_name,
                    amount: investor.bid_amount,
                    image: investor.image
                  }));

                  console.log('INVESTORS:', this.investors);

                  this.totalFunding = leaderboard.total_bid;
                },
                error: error => {
                  console.error('Leaderboard loading failed:', error);
                  this.investors = [];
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
  }
}