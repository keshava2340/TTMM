import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AdminService {

  private readonly baseUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  private authHeaders(): HttpHeaders {
    const token = localStorage.getItem('ttmm_access');

    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }

  // DASHBOARD
  getDashboard(): Observable<any> {
    return this.http.get(
      `${this.baseUrl}admin/dashboard`,
      { headers: this.authHeaders() }
    );
  }

  // INVESTORS
  getInvestors(): Observable<any[]> {
    return this.http.get<any[]>(
      `${this.baseUrl}admin/investors`,
      { headers: this.authHeaders() }
    );
  }

  addInvestor(data: FormData): Observable<any> {
    return this.http.post(
      `${this.baseUrl}admin/investors`,
      data,
      { headers: this.authHeaders() }
    );
  }

  updateInvestor(id: number, data: FormData): Observable<any> {
    return this.http.put(
      `${this.baseUrl}admin/investors/${id}`,
      data,
      { headers: this.authHeaders() }
    );
  }

  deleteInvestor(id: number): Observable<any> {
    return this.http.delete(
      `${this.baseUrl}admin/investors/${id}`,
      { headers: this.authHeaders() }
    );
  }

  // STARTUPS
  getStartups(): Observable<any[]> {
    return this.http.get<any[]>(
      `${this.baseUrl}admin/startups`,
      { headers: this.authHeaders() }
    );
  }

  addStartup(data: FormData): Observable<any> {
    return this.http.post(
      `${this.baseUrl}admin/startups`,
      data,
      { headers: this.authHeaders() }
    );
  }

  updateStartup(id: number, data: FormData): Observable<any> {
    return this.http.put(
      `${this.baseUrl}admin/startups/${id}`,
      data,
      { headers: this.authHeaders() }
    );
  }

  deleteStartup(id: number): Observable<any> {
    return this.http.delete(
      `${this.baseUrl}admin/startups/${id}`,
      { headers: this.authHeaders() }
    );
  }

  // INVESTMENTS
  getInvestments(): Observable<any[]> {
    return this.http.get<any[]>(
      `${this.baseUrl}admin/investments`,
      { headers: this.authHeaders() }
    );
  }

  // EVENT CONTROL
  getEventControl(): Observable<any> {
    return this.http.get(
      `${this.baseUrl}admin/event-control`,
      { headers: this.authHeaders() }
    );
  }

  updateEventControl(data: any): Observable<any> {
    return this.http.put(
      `${this.baseUrl}admin/event-control/update`,
      data,
      { headers: this.authHeaders() }
    );
  }

  // CSV REPORT
  downloadStartupReport(startupId: number): Observable<Blob> {
    return this.http.get(
      `${this.baseUrl}admin/reports/startup/${startupId}`,
      {
        headers: this.authHeaders(),
        responseType: 'blob'
      }
    );
  }
  // SESSIONS

getSessions(): Observable<any[]> {
  return this.http.get<any[]>(
    `${this.baseUrl}admin/sessions`,
    { headers: this.authHeaders() }
  );
}

getSessionDetails(startupId: number): Observable<any> {
  return this.http.get(
    `${this.baseUrl}admin/sessions/${startupId}`,
    { headers: this.authHeaders() }
  );
}
}