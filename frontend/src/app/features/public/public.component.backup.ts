import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { interval, Subscription } from 'rxjs';
import { switchMap, startWith } from 'rxjs/operators';
import { ApiService, StartupLeaderboardResponse } from '../../core/services/api.service';
import { PortalControl } from '../../core/models/bidding.model';
import { Startup } from '../../core/models/startup.model';
import { Bid } from '../../core/models/investor.model';
import { BiddingChartComponent } from '../../shared/components/bidding-chart/bidding-chart';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-public',
  standalone: true,
  imports: [CommonModule, RouterModule, BiddingChartComponent],

  template: `
    <main class="public-page">

      <header class="public-header">
        <a class="brand" routerLink="/public" aria-label="E-Cell IIT Bombay">
          <span class="brand-mark">E</span>
          <span>
            <strong>e-cell</strong>
            <small>IIT BOMBAY</small>
          </span>
        </a>
        <a class="nav-cta" routerLink="/login">
          Investor login <span>↗</span>
        </a>
      </header>

      <section class="public-hero">
        <p class="eyebrow">E-CELL IIT BOMBAY PRESENTS</p>
        <h1>TTMM <span>2026</span></h1>
        <p class="hero-subtitle">The Ten Minute Millionaire</p>

        <span class="round-status" [class.round-closed]="!biddingLive">
          <i></i>
          {{ biddingLive ? 'BIDDING LIVE' : 'BIDDING CLOSED' }}
        </span>
      </section>

      <!-- STARTUP DETAILS TABLE -->
      <section class="startup-table-panel">
        <div class="table-heading">
          <div>
            <p class="eyebrow">THE STARTUP LINEUP</p>
            <h2>Startup Details</h2>
            <p class="table-subtitle">
              Explore the startups participating in TTMM 2026.
            </p>
          </div>
          <span class="startup-count">{{ startups.length }} STARTUPS</span>
        </div>

        <div class="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>STARTUP NAME</th>
                <th>DAY</th>
                <th>FUNDING RAISED</th>
                <th>EXPECTED FUNDING</th>
                <th>OVERVIEW</th>
                <th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let startup of startups; let i = index"
                  [class.current-row]="currentStartup?.id === startup.id">
                <td class="serial-number">{{ i + 1 }}</td>

                <td class="startup-name">
                  <strong>{{ startup.name }}</strong>
                  <span *ngIf="currentStartup?.id === startup.id" class="current-tag">
                    LIVE
                  </span>
                </td>

                <td>
                  <span class="day-tag">DAY {{ startup.day }}</span>
                </td>

                <td class="funding-cell">
                  <strong>{{ getFundingRaised(startup) | currency:'INR':'symbol':'1.0-0' }}</strong>
                  <div class="funding-track">
                    <span [style.width.%]="getFundingProgress(startup)"></span>
                  </div>
                </td>

                <td class="expected-cell">
                  {{ expectedFunding | currency:'INR':'symbol':'1.0-0' }}
                </td>

                <td class="overview-cell">
                  {{ startup.bid_overview || 'Details not available' }}
                </td>

                <td>
                  <span class="status-tag"
                        [class.status-live]="currentStartup?.id === startup.id"
                        [class.status-funded]="isFunded(startup)">
                    {{ isFunded(startup) ? 'TARGET REACHED' :
                       (currentStartup?.id === startup.id ? 'ON STAGE' : 'REGISTERED') }}
                  </span>
                </td>
              </tr>

              <tr *ngIf="startups.length === 0">
                <td colspan="7" class="empty-table">
                  No startup details are available yet.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- LIVE BIDDING CHART -->
      <section class="chart-panel">
        <div class="chart-heading">
          <div>
            <p class="eyebrow">LIVE INVESTOR ACTIVITY</p>
            <h2>Live Bidding Chart</h2>
          </div>
          <span class="live-updates">
            <i></i> LIVE UPDATES
          </span>
        </div>
        <div class="chart-area">
          <app-bidding-chart [bids]="chartBids"></app-bidding-chart>
        </div>
      </section>

      <!-- CURRENT STARTUP LEADERBOARD -->
      <section class="leaderboard-panel">
        <div class="table-heading">
          <div>
            <p class="eyebrow">LIVE INVESTOR RANKING</p>
            <h2>Startup Leaderboard</h2>
            <p class="table-subtitle">
              Current bids for the startup pitching right now.
            </p>
          </div>
          <span class="startup-count" *ngIf="currentStartup">
            {{ currentStartup.name }}
          </span>
        </div>

        <div class="table-wrapper" *ngIf="currentStartup && leaderboard">
          <table class="leaderboard-table">
            <thead>
              <tr>
                <th>RANK</th>
                <th>INVESTOR NAME</th>
                <th>BID AMOUNT</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let investor of leaderboard.investors; let i = index">
                <td class="serial-number">{{ i + 1 }}</td>
                <td class="leaderboard-investor">{{ investor.investor_name }}</td>
                <td class="leaderboard-amount">
                  {{ investor.bid_amount | currency:'INR':'symbol':'1.0-0' }}
                </td>
              </tr>
              <tr *ngIf="leaderboard.investors.length === 0">
                <td colspan="3" class="empty-table">
                  No investors have bid on this startup yet.
                </td>
              </tr>
              <tr class="leaderboard-total">
  <td colspan="3">
    <div class="total-content">
      <span>TOTAL BIDDING</span>
      <strong>{{ leaderboard.total_bid | currency:'INR':'symbol':'1.0-0' }}</strong>
    </div>
  </td>
</tr>
            </tbody>
          </table>
        </div>

        <div class="leaderboard-empty" *ngIf="!currentStartup">
          No startup is currently pitching.
        </div>
      </section>

      <footer class="public-footer">
        <span>THE ENTREPRENEURSHIP CELL · IIT BOMBAY</span>
        <a href="https://www.ecell.in/" target="_blank" rel="noopener">
          ecell.in ↗
        </a>
      </footer>

    </main>
  `,

  styles: [`
    :host {
      display: block;
      min-height: 100vh;
    }

    .public-page {
      min-height: 100vh;
      background:
        radial-gradient(ellipse at 50% -15%, rgba(184,104,24,.12), transparent 48%),
        #100f0e;
      color: #f4eee4;
      padding: 0 clamp(18px,5.5vw,90px);
      font-family: 'DM Sans', sans-serif;
    }

    .public-header {
      height: 82px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid rgba(244,238,228,.12);
    }

    .brand {
      display: inline-flex;
      align-items: center;
      gap: 11px;
      color: #f4eee4;
      text-decoration: none;
    }

    .brand-mark {
      width: 39px;
      height: 39px;
      border: 1px solid #d99a35;
      display: grid;
      place-items: center;
      color: #efa92f;
      font: 800 24px 'Manrope',sans-serif;
    }

    .brand strong {
      display: block;
      font: 800 20px 'Manrope',sans-serif;
      line-height: 1;
    }

    .brand small {
      display: block;
      font-size: 8px;
      letter-spacing: 2.4px;
      color: #aaa197;
      margin-top: 5px;
    }

    .nav-cta {
      display: inline-flex;
      align-items: center;
      gap: 18px;
      border: 1px solid #f0b13c;
      padding: 13px 19px;
      color: #17120c;
      background: linear-gradient(135deg, #f5bd54, #d98b22);
      text-decoration: none;
      font-size: 12px;
      font-weight: 900;
      letter-spacing: .4px;
      box-shadow: 0 7px 24px rgba(217,139,34,.2);
      transition: transform .2s ease, box-shadow .2s ease;
    }

    .nav-cta:hover {
      transform: translateY(-2px);
      box-shadow: 0 11px 30px rgba(217,139,34,.32);
    }

    .nav-cta span {
      font-size: 17px;
      line-height: 1;
    }

    .public-hero {
      text-align: center;
      padding: 55px 16px 44px;
    }

    .eyebrow {
      font-size: 10px;
      letter-spacing: 2.3px;
      font-weight: 800;
      color: #e6a52e;
      margin: 0 0 12px;
    }

    .public-hero h1 {
      font: 800 clamp(48px,6vw,76px)/1 'Manrope',sans-serif;
      letter-spacing: -3px;
      margin: 0;
      color: #f4eee4;
    }

    .public-hero h1 span {
      color: #efa52b;
    }

    .hero-subtitle {
      font-size: clamp(16px,2vw,23px);
      color: #c4b9ad;
      margin: 13px 0 18px;
    }

    .round-status {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      background: #b73531;
      color: #fff;
      border-radius: 30px;
      padding: 10px 18px;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 1px;
    }

    .round-status i {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #fff;
    }

    .round-status:not(.round-closed) {
      background: #286c4a;
    }

    .chart-panel,
    .startup-table-panel,
    .leaderboard-panel {
      max-width: 1500px;
      margin: 0 auto 42px;
      background: linear-gradient(145deg,rgba(39,34,29,.97),rgba(26,23,20,.98));
      border: 1px solid rgba(224,163,62,.23);
      padding: 28px 30px 24px;
      box-shadow: 0 28px 80px rgba(0,0,0,.25);
    }

    .leaderboard-panel {
      max-width: 1500px;
      margin: 0 auto 42px;
      padding: 28px 30px 24px;
    }

    .leaderboard-table {
      min-width: 0;
    }

    .leaderboard-investor {
      color: #f4eee4;
      font-weight: 700;
    }

    .leaderboard-amount {
      color: #f5bd54;
      font-weight: 800;
      white-space: nowrap;
    }

.leaderboard-total td {
  text-align: center;
  padding: 25px 15px;
  background: rgba(239,169,47,.13);
  border-top: 2px solid #e6a52e;
  border-bottom: 0;
}

.total-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.total-content span {
  color: #f5bd54;
  font-size: 16px;
  font-weight: 900;
  letter-spacing: 2px;
}

.total-content strong {
  color: #ffffff;
  font-size: 28px;
  font-weight: 900;
}

    .leaderboard-empty {
      padding: 28px 10px;
      color: #a99e92;
      text-align: center;
      font-size: 13px;
    }

    .chart-heading,
    .table-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      margin-bottom: 22px;
    }

    .chart-heading .eyebrow,
    .table-heading .eyebrow {
      margin-bottom: 8px;
    }

    .chart-heading h2,
    .table-heading h2 {
      font: 700 26px 'Manrope',sans-serif;
      margin: 0;
      letter-spacing: -.7px;
    }

    .live-updates {
      font-size: 9px;
      letter-spacing: 1.3px;
      color: #b6aa9d;
    }

    .live-updates i {
      display: inline-block;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #82b99a;
      margin-right: 7px;
    }

    .chart-area {
      height: 420px;
      position: relative;
    }

    /* STARTUP TABLE */

    .startup-table-panel {
      padding: 34px;
      margin-bottom: 55px;
      border-color: rgba(224,163,62,.4);
    }

    .table-subtitle {
      color: #a99e92;
      font-size: 13px;
      margin: 9px 0 0;
    }

    .startup-count {
      color: #17120c;
      background: linear-gradient(135deg,#f5bd54,#d98b22);
      padding: 11px 17px;
      font-size: 10px;
      font-weight: 900;
      letter-spacing: 1px;
      white-space: nowrap;
    }

    .table-wrapper {
      width: 100%;
      overflow-x: auto;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      min-width: 1050px;
      text-align: left;
    }

    thead {
      background: rgba(239,169,47,.09);
    }

    th {
      color: #e8aa3b;
      font-size: 10px;
      letter-spacing: 1.4px;
      font-weight: 800;
      padding: 18px 16px;
      border-bottom: 1px solid rgba(239,169,47,.3);
    }

    td {
      padding: 19px 16px;
      font-size: 13px;
      color: #d3c9bd;
      border-bottom: 1px solid rgba(244,238,228,.09);
    }

    tbody tr {
      transition: background .2s ease;
    }

    tbody tr:hover {
      background: rgba(239,169,47,.07);
    }

    tbody tr.current-row {
      background: rgba(239,169,47,.09);
      box-shadow: inset 3px 0 #efa52b;
    }

    .serial-number {
      color: #92877a;
      font-weight: 700;
    }

    .startup-name strong {
      color: #f4eee4;
      font-size: 14px;
    }

    .current-tag {
      display: inline-block;
      margin-left: 10px;
      padding: 4px 7px;
      background: #286c4a;
      color: white;
      font-size: 9px;
      font-weight: 800;
      letter-spacing: .7px;
    }

    .day-tag {
      color: #f0b13c;
      font-weight: 700;
      font-size: 11px;
    }

    .funding-cell {
      min-width: 150px;
      color: #f4eee4;
      font-weight: 800;
    }

    .funding-cell strong {
      color: #f4eee4;
      font-size: 14px;
    }

    .funding-track {
      width: 105px;
      height: 5px;
      margin-top: 9px;
      overflow: hidden;
      background: rgba(244,238,228,.12);
      border-radius: 10px;
    }

    .funding-track span {
      display: block;
      height: 100%;
      background: linear-gradient(90deg, #d98b22, #f5bd54);
      border-radius: inherit;
      transition: width .3s ease;
    }

    .expected-cell {
      color: #e8c98f;
      font-weight: 700;
      white-space: nowrap;
    }

    .status-tag.status-funded {
      color: #f5bd54;
      border-color: rgba(245,189,84,.5);
      background: rgba(217,139,34,.13);
    }

    .overview-cell {
      max-width: 300px;
      line-height: 1.6;
      color: #a99e92;
    }

    .status-tag {
      display: inline-block;
      padding: 7px 10px;
      border: 1px solid rgba(244,238,228,.2);
      color: #aaa197;
      font-size: 9px;
      font-weight: 800;
      letter-spacing: .8px;
      white-space: nowrap;
    }

    .status-tag.status-live {
      color: #9ed4b2;
      border-color: rgba(130,185,154,.45);
      background: rgba(40,108,74,.15);
    }

    .empty-table {
      text-align: center;
      padding: 45px 15px;
      color: #a99e92;
      font-size: 14px;
    }

    /* FOOTER */

    .public-footer {
      min-height: 72px;
      border-top: 1px solid rgba(244,238,228,.12);
      display: flex;
      align-items: center;
      justify-content: space-between;
      color: #8f857a;
      font-size: 9px;
      letter-spacing: 1.5px;
    }

    .public-footer a {
      color: #e9a832;
      text-decoration: none;
    }

    @media(max-width:650px) {
      .public-header {
        height: 70px;
      }

      .public-hero {
        padding: 48px 8px 35px;
      }

      .chart-panel,
      .startup-table-panel,
      .leaderboard-panel {
        padding: 22px 14px 16px;
        margin-bottom: 32px;
      }

      .chart-heading h2,
      .table-heading h2 {
        font-size: 19px;
      }

      .chart-area {
        height: 340px;
      }

      .table-heading {
        align-items: flex-start;
      }

      .startup-count {
        padding: 8px;
        font-size: 9px;
      }

      .public-footer {
        font-size: 8px;
        gap: 15px;
        letter-spacing: .8px;
      }
    }
  `]
})

export class PublicComponent implements OnInit, OnDestroy {

  portal: PortalControl | null = null;
  currentStartup: Startup | null = null;

  startups: Startup[] = [];
  chartBids: Bid[] = [];
  leaderboard: StartupLeaderboardResponse | null = null;

  private subscription = new Subscription();
  private startupIdLoaded: number | null = null;

  get biddingLive(): boolean {
    return !!this.portal &&
      this.portal.current_scene === 1 &&
      this.portal.allow_bids &&
      !!this.currentStartup;
  }

  // total_bid is calculated by the Django StartupFetchSerializer.
  getFundingRaised(startup: Startup): number {
    const row = startup as Startup & { total_bid?: number };
    return Number(row.total_bid ?? 0);
  }

  // required_bidding_amount comes from the portal_control API response.
  get expectedFunding(): number {
    const control = this.portal as (PortalControl & {
      required_bidding_amount?: number;
    }) | null;
    return Number(control?.required_bidding_amount ?? 35);
  }

  getFundingProgress(startup: Startup): number {
    if (this.expectedFunding <= 0) return 0;
    return Math.min(100, (this.getFundingRaised(startup) / this.expectedFunding) * 100);
  }

  isFunded(startup: Startup): boolean {
    return this.getFundingRaised(startup) >= this.expectedFunding;
  }

  constructor(private api: ApiService) {}

  ngOnInit(): void {

    this.subscription.add(
      interval(environment.refreshInterval)
        .pipe(
          startWith(0),
          switchMap(() => this.api.getPortalControl())
        )
        .subscribe({
          next: portal => {

            this.portal = portal;

            // Fetch all startup details
            this.loadStartups();

            if (portal.current_startup) {

              if (this.startupIdLoaded !== portal.current_startup) {
                this.startupIdLoaded = portal.current_startup;
                this.chartBids = [];
                this.leaderboard = null;
              }

              this.loadBidHistory(portal.current_startup);
              this.loadStartupLeaderboard(portal.current_startup);

            } else {

              this.startupIdLoaded = null;
              this.currentStartup = null;
              this.chartBids = [];
              this.leaderboard = null;

            }
          },

          error: error => console.error('Dashboard refresh failed', error)
        })
    );
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  private loadStartups(): void {

    this.api.getStartups().subscribe({

      next: rows => {

        this.startups = rows;

        this.currentStartup = this.portal?.current_startup
          ? rows.find(startup => startup.id === this.portal?.current_startup) || null
          : null;

      },

      error: error => console.error('Startup lookup failed', error)

    });
  }

  private loadBidHistory(id: number): void {

    this.api.getBidHistory(id).subscribe({

      next: response => {

        const latestByInvestor = new Map<string, Bid>();

        [...response.history].reverse().forEach(bid => {
          if (bid.investor_name) {
            latestByInvestor.set(bid.investor_name, bid);
          }
        });

        this.chartBids = Array.from(latestByInvestor.values());

      },

      error: error => console.error('Bid history lookup failed', error)

    });
  }

  private loadStartupLeaderboard(id: number): void {
    this.api.getStartupLeaderboard(id).subscribe({
      next: response => {
        this.leaderboard = response;
      },
      error: error => console.error('Startup leaderboard lookup failed', error)
    });
  }
}