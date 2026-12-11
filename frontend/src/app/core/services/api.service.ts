import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { Startup } from '../models/startup.model';
import { Investor, Bid } from '../models/investor.model';
import { PortalControl } from '../models/bidding.model';

export interface StartupLeaderboardResponse {
  startup_name: string;
  investors: {
    investor_name: string;
    bid_amount: number;
    image: string | null;
  }[];
  total_bid: number;
}

@Injectable({ providedIn: 'root' })
export class ApiService {

  private readonly baseUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  login(
    username: string,
    password: string
  ): Observable<{ access: string; refresh: string }> {
    return this.http.post<{ access: string; refresh: string }>(
      `${this.baseUrl}token`,
      { username, password }
    );
  }

  getDemoLoginUsers(): Observable<{
    usernames: string[];
    investors?: { username: string; name: string }[];
  }> {
    return this.http.get<{
      usernames: string[];
      investors?: { username: string; name: string }[];
    }>(
      `${this.baseUrl}local_demo_login`
    );
  }

  getLocalInvestorOptions(): Observable<{
    username: string;
    name: string;
  }[]> {
    return this.http.get<{
      username: string;
      name: string;
    }[]>(`${this.baseUrl}local_investor_options`);
  }

  loginLocalInvestor(username: string): Observable<{ access: string; refresh: string }> {
    return this.http.post<{ access: string; refresh: string }>(
      `${this.baseUrl}local_investor_options`,
      { username }
    );
  }

  loginDemo(username: string): Observable<{ access: string; refresh: string }> {
    return this.http.post<{ access: string; refresh: string }>(
      `${this.baseUrl}local_demo_login`,
      { username }
    );
  }

  getPortalControl(): Observable<PortalControl> {
    return this.http.get<PortalControl>(
      `${this.baseUrl}portal_control`
    );
  }

  getStartups(): Observable<Startup[]> {
    return this.http.get<Startup[]>(
      `${this.baseUrl}startup_fetch`
    );
  }

  getInvestorProfile(): Observable<Investor> {
    return this.http.get<Investor>(
      `${this.baseUrl}get_investor_profile`,
      { headers: this.authHeaders() }
    );
  }

  getOwnFunding(): Observable<{
    success: boolean;
    has_bid: boolean;
    bid?: number;
  }> {
    return this.http.get<{
      success: boolean;
      has_bid: boolean;
      bid?: number;
    }>(
      `${this.baseUrl}get_own_funding`,
      { headers: this.authHeaders() }
    );
  }

  submitBid(
    startupId: number,
    amount: number
  ): Observable<{ success: boolean; total_bid: number }> {
    return this.http.post<{ success: boolean; total_bid: number }>(
      `${this.baseUrl}bidding`,
      { startup: startupId, bid: amount },
      { headers: this.authHeaders() }
    );
  }

  getBidHistory(
    startupId: number
  ): Observable<{
    startup_name: string;
    history: Bid[];
    total_entries: number;
  }> {
    return this.http.get<{
      startup_name: string;
      history: Bid[];
      total_entries: number;
    }>(
      `${this.baseUrl}bid_history/startup/${startupId}`
    );
  }

  getStartupLeaderboard(
    startupId: number
  ): Observable<StartupLeaderboardResponse> {
    return this.http.get<StartupLeaderboardResponse>(
      `${this.baseUrl}startup_leaderboard/${startupId}`
    );
  }

  private authHeaders(): HttpHeaders {
    const token = localStorage.getItem('ttmm_access');

    return new HttpHeaders(
      token ? { Authorization: `Bearer ${token}` } : {}
    );
  }
}
