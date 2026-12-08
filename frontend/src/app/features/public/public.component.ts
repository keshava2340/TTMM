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
          <img class="brand-logo" src="data:image/webp;base64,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" alt="E-Cell IIT Bombay">
        </a>

        <div class="header-center">THE ENTREPRENEURSHIP CELL</div>

        <a class="nav-cta" routerLink="/login">
          <span>INVESTOR LOGIN</span>
        </a>
      </header>

      <section class="public-hero">
        <div class="hero-content">
          <h1>TTMM <span>2026</span></h1>
          <span class="round-status" [class.round-closed]="!biddingLive">
            <i></i>
            {{ biddingLive ? 'BIDDING LIVE' : 'BIDDING CLOSED' }}
          </span>
        </div>
      </section>

      <!-- STARTUP DETAILS TABLE -->
      <section class="startup-table-panel">
        <div class="table-heading">
          <div>
            <h2>Startup Details</h2>
          </div>
          <button class="history-button" type="button" (click)="openStartupHistory()"
                  aria-label="View previous startup bidding history">
            STARTUPS HISTORY
          </button>
        </div>

        <div class="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>STARTUP NAME</th>
                <th>DAY</th>
                <th>FUNDING RAISED</th>
                <th>EXPECTED FUNDING</th>
                <th>STATUS</th>
              </tr>
            </thead>
            <tbody>
             <tr *ngFor="let startup of activeStartups; let i = index" 
                  [class.current-row]="currentStartup?.id === startup.id">
                <td class="startup-name">
                  <strong>{{ startup.name }}</strong>
                </td>

                <td>
                  <span class="day-tag">DAY {{ startup.day }}</span>
                </td>

                <td class="funding-cell">
                  <strong>₹{{ getFundingRaised(startup) | number:'1.0-0' }} L</strong>
                  <div class="funding-track">
                    <span [style.width.%]="getFundingProgress(startup)"></span>
                  </div>
                </td>

                <td class="expected-cell">
                  ₹{{ expectedFunding | number:'1.0-0' }} L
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
<tr *ngIf="activeStartups.length === 0">
              
                <td colspan="5" class="empty-table">
                  No startup details are available yet.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- PREVIOUS STARTUP BIDDING HISTORY MODAL -->
      <div class="history-backdrop" *ngIf="historyModalOpen"
           (click)="closeStartupHistory()">
        <section class="history-modal" role="dialog" aria-modal="true"
                 aria-labelledby="history-modal-title" (click)="$event.stopPropagation()">
          <div class="history-modal-heading">
            <div>
              <p class="eyebrow">PAST BIDDING ACTIVITY</p>
              <h2 id="history-modal-title">Startup Bidding History</h2>
            </div>
            <button class="history-close" type="button" aria-label="Close"
                    (click)="closeStartupHistory()">×</button>
          </div>

          <p class="history-loading" *ngIf="historyStartups.length === 0">
            No previous startups are available yet.
          </p>

          <div class="history-table-wrap" *ngIf="historyStartups.length > 0">
            <table class="history-table startup-history-table">
              <thead>
                <tr>
                  <th>STARTUP NAME</th>
                  <th>DAY</th>
                  <th>FUNDING RAISED</th>
                  <th>EXPECTED FUNDING</th>
                  <th>STATUS</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let startup of historyStartups">
                  <td class="startup-name"><strong>{{ startup.name }}</strong></td>
                  <td><span class="day-tag">DAY {{ startup.day }}</span></td>
                  <td class="funding-cell">
                    <strong>₹{{ getFundingRaised(startup) | number:'1.0-0' }} L</strong>
                    <div class="funding-track">
                      <span [style.width.%]="getFundingProgress(startup)"></span>
                    </div>
                  </td>
                  <td class="expected-cell">₹{{ expectedFunding | number:'1.0-0' }} L</td>
                  <td>
                    <span class="status-tag"
                          [class.status-funded]="isFunded(startup)">
                      {{ isFunded(startup) ? 'TARGET REACHED' : 'COMPLETED' }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <!-- LIVE BIDDING CHART -->
      <section class="chart-panel">
        <div class="chart-heading">
          <div>
            <p class="eyebrow">LIVE INVESTOR ACTIVITY</p>
            <h2>Live Bidding Chart</h2>
          </div>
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
    :host { display: block; min-height: 100vh; }

    .public-page {
      --gold: #e4ad55;
      --gold-bright: #f2c477;
      --ink: #10100f;
      --panel: #191917;
      --muted: #aaa69e;
      min-height: 100vh;
      padding: 0 clamp(18px, 5vw, 84px);
      color: #f4f0e8;
      background: radial-gradient(ellipse at 50% 0%, rgba(176,125,55,.13), transparent 38%), #10100f;
      font-family: 'DM Sans', sans-serif;
    }

    .public-header {
      min-height: 100px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 24px;
      border-bottom: 1px solid rgba(255,255,255,.12);
      position: relative;
    }
    .brand {
      display: inline-flex;
      align-items: center;
      flex: 0 0 auto;
      text-decoration: none;
    }
    .brand-logo {
      display: block;
      width: 76px;
      height: 86px;
      object-fit: contain;
      mix-blend-mode: screen;
    }
    .header-center {
      position: static;
      transform: none;
      flex: 1 1 auto;
      margin: 0 28px;
      text-align: center;
      color: #c2b9aa;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 2.2px;
      white-space: nowrap;
    }
    .nav-cta {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      line-height: 1;
      gap: 0;
      width: 210px;
      min-width: 210px;
      flex: 0 0 210px;
      min-height: 54px;
      padding: 14px 6px;
      position: relative;
      left: 0;
      margin-left: auto;
      margin-right: -20px;
      color: #17130d;
      background: linear-gradient(135deg, #f4d18d, #dca94f);
      border: 1px solid rgba(255,230,180,.65);
      border-radius: 3px;
      box-shadow: 0 5px 18px rgba(0,0,0,.24), inset 0 1px 0 rgba(255,255,255,.45);
      text-decoration: none;
      font-size: 14px;
      font-weight: 850;
      letter-spacing: 1.3px;
      transition: background .2s ease, transform .2s ease, box-shadow .2s ease;
    }
    .nav-cta:hover {
      background: linear-gradient(135deg, #ffe2a8, #e8b85e);
      transform: translateY(-2px);
      box-shadow: 0 9px 24px rgba(0,0,0,.32), inset 0 1px 0 rgba(255,255,255,.55);
    }

    .public-hero {
      min-height: 165px;
      display: grid;
      place-items: center;
      text-align: center;
      padding: 14px 12px 24px;
      position: relative;
    }

    .hero-content {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 24px;
      width: 100%;
    }

    .public-hero h1 {
      margin: 0;
      color: #f5f1e9;
      font: 900 clamp(46px, 6.6vw, 90px)/.95 'Manrope', sans-serif;
      letter-spacing: -1.5px;
      text-transform: uppercase;
    }

    .public-hero h1 span {
      color: var(--gold-bright);
    }

    .round-status {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
      min-width: 190px;
      padding: 14px 24px;
      border: 1px solid rgba(120,190,145,.42);
      background: linear-gradient(135deg, rgba(38,105,69,.24), rgba(38,105,69,.10));
      color: #b8e3c6;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 2px;
      box-shadow: 0 8px 28px rgba(0,0,0,.18), inset 0 1px 0 rgba(255,255,255,.05);
    }

    .round-status i {
      width: 9px;
      height: 9px;
      flex: 0 0 9px;
      border-radius: 50%;
      background: #8bd2a5;
      box-shadow: 0 0 0 4px rgba(139,210,165,.12), 0 0 14px rgba(139,210,165,.65);
    }

    .round-status.round-closed {
      color: #efaaa5;
      border-color: rgba(190,75,65,.42);
      background: linear-gradient(135deg, rgba(150,48,42,.22), rgba(150,48,42,.09));
    }

    .round-status.round-closed i {
      background: #e58b83;
      box-shadow: 0 0 0 4px rgba(229,139,131,.12), 0 0 14px rgba(229,139,131,.55);
    }

    .chart-panel, .startup-table-panel, .leaderboard-panel {
      max-width: 1500px; margin: 0 auto 34px; padding: 30px clamp(18px, 2.6vw, 36px);
      background: linear-gradient(145deg, rgba(31,30,27,.98), rgba(23,23,21,.98));
      border: 1px solid rgba(228,173,85,.19); box-shadow: 0 22px 60px rgba(0,0,0,.22);
    }
    .startup-table-panel { margin-bottom: 42px; }
    .chart-heading, .table-heading { display: flex; align-items: center; justify-content: space-between; gap: 20px; margin-bottom: 25px; }
    .chart-heading .eyebrow, .table-heading .eyebrow { margin-bottom: 8px; }
    .chart-heading h2, .table-heading h2 { margin: 0; color: #f4f0e8; font: 700 clamp(24px, 2.5vw, 32px) 'Manrope',sans-serif; letter-spacing: -.7px; }
    .chart-heading h2 { font-size: clamp(27px, 2.8vw, 36px); }
    .table-subtitle { margin: 9px 0 0; color: var(--muted); font-size: 14px; line-height: 1.5; }
    .startup-count { padding: 11px 15px; color: #1b1710; background: var(--gold-bright); font-size: 10px; font-weight: 900; letter-spacing: 1px; white-space: nowrap; }
    .history-button {
      min-width: 190px;
      min-height: 52px;
      padding: 0 20px;
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: #17130d;
      background: linear-gradient(135deg, #f4d18d, #dca94f);
      border: 1px solid rgba(255,230,180,.65);
      border-radius: 3px;
      box-shadow: 0 5px 18px rgba(0,0,0,.22), inset 0 1px 0 rgba(255,255,255,.45);
      font: 800 12px 'DM Sans', sans-serif;
      letter-spacing: 1.2px;
      white-space: nowrap;
      cursor: pointer;
      transition: transform .2s ease, box-shadow .2s ease;
    }
    .history-button:hover { transform: translateY(-2px); box-shadow: 0 9px 24px rgba(0,0,0,.3); }
    .history-backdrop {
      position: fixed; inset: 0; z-index: 1000;
      display: flex; align-items: center; justify-content: center;
      padding: 24px; background: rgba(0,0,0,.78); backdrop-filter: blur(6px);
    }
    .history-modal {
      width: min(900px, 100%); max-height: min(80vh, 760px); overflow-y: auto;
      padding: clamp(20px, 3vw, 34px);
      color: #f4f0e8; background: linear-gradient(145deg, #24221d, #171715);
      border: 1px solid rgba(228,173,85,.38); box-shadow: 0 25px 90px rgba(0,0,0,.55);
    }
    .history-modal-heading { display:flex; align-items:flex-start; justify-content:space-between; gap:20px; margin-bottom:24px; }
    .history-modal-heading .eyebrow { margin:0 0 8px; }
    .history-modal-heading h2 { margin:0; font:700 clamp(22px, 3vw, 30px) 'Manrope',sans-serif; }
    .history-close {
      width:38px; height:38px; flex:0 0 38px; color:#f4f0e8;
      background:rgba(255,255,255,.06); border:1px solid rgba(255,255,255,.16);
      font-size:26px; line-height:1; cursor:pointer;
    }
    .history-loading,.history-empty { color:var(--muted); padding:18px 0; font-size:14px; }
    .history-startup { margin-top:18px; border:1px solid rgba(228,173,85,.18); }
    .history-startup-title { display:flex; align-items:center; justify-content:space-between; gap:14px; padding:14px 16px; background:rgba(228,173,85,.09); }
    .history-startup-title h3 { margin:0; color:#f5f1e9; font-size:16px; }
    .history-startup-title span { color:var(--gold-bright); font-size:10px; font-weight:900; letter-spacing:1px; }
    .history-table-wrap { overflow-x:auto; }
    .history-table { min-width: 760px; }
    .history-table th,.history-table td { padding:15px 14px; font-size:14px; }
    .startup-history-table .startup-name strong { font-size:16px; }
    .startup-history-table .funding-cell strong,
    .startup-history-table .expected-cell { font-size:15px; }
    .history-table th:last-child,.history-table td:last-child { text-align:right; color:var(--gold-bright); }

    .chart-area { height: 390px; position: relative; }

    .table-wrapper { width: 100%; overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; min-width: 1050px; text-align: left; }
    thead { background: rgba(228,173,85,.08); }
    th { padding: 18px 16px; color: var(--gold-bright); border-bottom: 1px solid rgba(228,173,85,.25); font-size: 12px; font-weight: 800; letter-spacing: 1.1px; white-space: nowrap; }
    td { padding: 21px 16px; color: #e5dfd5; border-bottom: 1px solid rgba(255,255,255,.075); font-size: 16px; line-height: 1.55; }
    tbody tr { transition: background .2s ease; }
    tbody tr:hover { background: rgba(228,173,85,.045); }
    tbody tr.current-row { background: rgba(228,173,85,.075); box-shadow: inset 3px 0 var(--gold); }
    .serial-number { color: #918b80; font-weight: 800; }
    .startup-name strong { color: #f5f1e9; font-size: 18px; font-weight: 750; }
    .current-tag { display: inline-block; margin-left: 9px; padding: 4px 7px; color: #a9dbb9; background: rgba(38,105,69,.25); font-size: 9px; font-weight: 900; letter-spacing: .8px; }
    .day-tag { color: #f4f0e8; font-size: 15px; font-weight: 700; white-space: nowrap; }
    .funding-cell { min-width: 160px; color: #f4f0e8; font-weight: 800; }
    .funding-cell strong { color: #f5f1e9; font-size: 18px; font-weight: 800; }
    .funding-track { width: 120px; height: 6px; margin-top: 10px; overflow: hidden; background: rgba(255,255,255,.12); border-radius: 20px; }
    .funding-track span { display: block; height: 100%; background: linear-gradient(90deg, #b77d32, #f2c477); border-radius: inherit; transition: width .3s ease; }
    .expected-cell { color: #f4f0e8; font-size: 17px; font-weight: 750; white-space: nowrap; }
    .overview-cell { max-width: 320px; color: #aaa69e; line-height: 1.65; }
    .status-tag { display: inline-block; padding: 8px 12px; border: 1px solid rgba(255,255,255,.17); color: #c8c2b8; font-size: 11px; font-weight: 800; letter-spacing: .7px; white-space: nowrap; }
    .status-tag.status-live { color: #a9dbb9; border-color: rgba(130,190,150,.4); background: rgba(38,105,69,.16); }
    .status-tag.status-funded { color: var(--gold-bright); border-color: rgba(242,196,119,.45); background: rgba(183,125,50,.13); }
    .empty-table { padding: 42px 15px; color: var(--muted); text-align: center; font-size: 14px; }

    .leaderboard-table { min-width: 0; }
    .leaderboard-table th:first-child, .leaderboard-table td:first-child { width: 18%; }
    .leaderboard-table th:last-child, .leaderboard-table td:last-child { text-align: right; }
    .leaderboard-investor { color: #f5f1e9; font-weight: 700; }
    .leaderboard-amount { color: var(--gold-bright); font-weight: 900; font-size: 15px; white-space: nowrap; }
    .leaderboard-total td { padding: 24px 15px; text-align: center !important; background: rgba(228,173,85,.10); border-top: 2px solid var(--gold); border-bottom: 0; }
    .total-content { display: flex; flex-direction: column; align-items: center; gap: 8px; }
    .total-content span { color: var(--gold-bright); font-size: 11px; font-weight: 900; letter-spacing: 2px; }
    .total-content strong { color: #fff; font-size: 28px; font-weight: 900; }
    .leaderboard-empty { padding: 32px 10px; color: var(--muted); text-align: center; font-size: 14px; }

    .public-footer {
      min-height: 100px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      margin-top: 12px;
      padding: 0 clamp(4px, 1.5vw, 22px);
      border-top: 1px solid rgba(228,173,85,.28);
      color: #c4b9a7;
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 2px;
    }
    .public-footer span {
      line-height: 1.6;
    }
    .public-footer a {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 11px 16px;
      color: var(--gold-bright);
      background: rgba(228,173,85,.08);
      border: 1px solid rgba(228,173,85,.28);
      border-radius: 3px;
      text-decoration: none;
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 1.2px;
      transition: background .2s ease, border-color .2s ease, transform .2s ease;
    }
    .public-footer a:hover {
      background: rgba(228,173,85,.16);
      border-color: rgba(242,196,119,.65);
      transform: translateY(-2px);
    }

    @media (max-width: 800px) {
      .header-center { display: none; }
      .public-page { padding: 0 18px; }
      .public-hero { min-height: 170px; padding: 34px 8px 19px; }
      .chart-panel, .startup-table-panel, .leaderboard-panel { padding: 23px 18px; margin-bottom: 26px; }
      .chart-area { height: 330px; }
    }
    @media (max-width: 560px) {
      .public-header { min-height: 78px; gap: 10px; }
      .brand-logo { width: 54px; height: 66px; }
      .nav-cta { width: auto; min-width: 0; flex: 0 1 auto; min-height: 46px; gap: 0; padding: 11px 10px; left: 0; margin: 0; font-size: 10px; letter-spacing: 1px; }
      .public-hero h1 { letter-spacing: -1px; }
      .hero-description { font-size: 12px; }
      .table-heading, .chart-heading { align-items: flex-start; }
      .startup-count { padding: 8px 9px; font-size: 8px; }
      .history-button { min-width: 150px; min-height: 44px; padding: 0 12px; font-size: 10px; }
      .history-backdrop { padding: 12px; }
      .history-modal { max-height: 88vh; }
      .history-startup-title { align-items:flex-start; }
      .chart-heading h2 { font-size: 25px; }
      .table-heading h2 { font-size: 21px; }
      .chart-area { height: 290px; }
      .public-footer { min-height: 90px; align-items: flex-start; justify-content: center; flex-direction: column; padding: 18px 4px; font-size: 11px; letter-spacing: 1.4px; }
      .public-footer a { font-size: 12px; padding: 9px 12px; }
      .total-content strong { font-size: 24px; }
    }


    @media (max-width: 650px) {
      .public-hero {
        min-height: 260px;
        padding: 34px 8px 19px;
      }

      .hero-content {
        gap: 19px;
      }

      .public-hero h1 {
        font-size: clamp(18px, 4.5vw, 28px);
        letter-spacing: -1.5px;
      }

      .round-status {
        min-width: 170px;
        padding: 12px 20px;
        font-size: 11px;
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

  historyModalOpen = false;

get historyStartups(): Startup[] {
  return this.startups.filter(startup => startup.status === 'COMPLETED');
}

get activeStartups(): Startup[] {
  return this.startups.filter(startup => startup.status === 'ON_STAGE');
}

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

  openStartupHistory(): void {
    this.historyModalOpen = true;
  }

  closeStartupHistory(): void {
    this.historyModalOpen = false;
  }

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