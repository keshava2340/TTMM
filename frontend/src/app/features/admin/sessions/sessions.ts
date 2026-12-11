import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';

@Component({
  selector: 'app-admin-sessions',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './sessions.html',
  styleUrl: './sessions.css'
})
export class SessionsComponent implements OnInit {

  sessions: any[] = [];
  search = '';
  loading = false;
  error = '';

  selectedSession: any = null;
  detailsLoading = false;

  constructor(private adminService: AdminService) {}

  ngOnInit(): void {
    this.loadSessions();
  }

  loadSessions(): void {
    this.loading = true;
    this.error = '';

    this.adminService.getSessions().subscribe({
      next: data => {
        this.sessions = data;
        this.loading = false;
      },
      error: () => {
        this.error = 'Unable to load completed sessions.';
        this.loading = false;
      }
    });
  }

  get filteredSessions(): any[] {
    const query = this.search.toLowerCase();

    return this.sessions.filter(session =>
      session.startup_name.toLowerCase().includes(query)
    );
  }

  openSession(session: any): void {
    this.detailsLoading = true;
    this.selectedSession = null;

    this.adminService.getSessionDetails(session.id).subscribe({
      next: data => {
        this.selectedSession = data;
        this.detailsLoading = false;
      },
      error: () => {
        this.error = 'Unable to load session details.';
        this.detailsLoading = false;
      }
    });
  }

  closeSession(): void {
    this.selectedSession = null;
  }

  downloadCSV(): void {
    if (!this.selectedSession) return;

    this.adminService.downloadStartupReport(
      this.selectedSession.id
    ).subscribe({
      next: blob => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');

        link.href = url;
        link.download = `session_${this.selectedSession.id}_report.csv`;
        link.click();

        window.URL.revokeObjectURL(url);
      },
      error: () => {
        this.error = 'Unable to download CSV report.';
      }
    });
  }
}