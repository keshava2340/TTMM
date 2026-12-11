import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-admin-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './settings.html',
  styleUrl: './settings.css'
})
export class SettingsComponent implements OnInit {

  saved = false;

  settings = {
    adminName: 'Administrator',
    adminEmail: '',
    organization: 'E-Cell IIT Bombay',

    emailNotifications: true,
    eventAlerts: true,
    bidAlerts: true,

    compactTable: false,
    showDashboardStats: true,
    darkMode: false
  };

  ngOnInit(): void {
    this.loadSettings();
  }

  loadSettings(): void {
    const stored = localStorage.getItem('ttmm_admin_settings');

    if (stored) {
      try {
        this.settings = {
          ...this.settings,
          ...JSON.parse(stored)
        };
      } catch {
        console.error('Unable to load saved settings.');
      }
    }
  }

  saveSettings(): void {
    localStorage.setItem(
      'ttmm_admin_settings',
      JSON.stringify(this.settings)
    );

    this.saved = true;

    setTimeout(() => {
      this.saved = false;
    }, 3000);
  }

  resetSettings(): void {
    const confirmed = window.confirm(
      'Reset all preferences to their default values?'
    );

    if (!confirmed) return;

    localStorage.removeItem('ttmm_admin_settings');

    this.settings = {
      adminName: 'Administrator',
      adminEmail: '',
      organization: 'E-Cell IIT Bombay',

      emailNotifications: true,
      eventAlerts: true,
      bidAlerts: true,

      compactTable: false,
      showDashboardStats: true,
      darkMode: false
    };

    this.saved = false;
  }
}