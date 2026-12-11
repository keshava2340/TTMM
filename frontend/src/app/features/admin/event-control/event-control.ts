import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';

@Component({
  selector: 'app-event-control',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './event-control.html',
  styleUrl: './event-control.css'
})
export class EventControlComponent implements OnInit {

  startups: any[] = [];
  loading = false;
  saving = false;
  error = '';
  success = '';

  eventControl: any = {
    day: 1,
    current_startup: null,
    scene: 1,
    allow_bids: false,
    force_reload: false,
    required_bidding_amount: 35
  };

  constructor(private adminService: AdminService) {}

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading = true;
    this.error = '';

    this.adminService.getStartups().subscribe({
      next: startups => {
        this.startups = startups.filter(
          startup => startup.status !== 'COMPLETED'
        );

        this.adminService.getEventControl().subscribe({
          next: data => {
            this.eventControl = {
              day: data.day,
              current_startup: data.current_startup,
              scene: data.scene,
              allow_bids: data.allow_bids,
              force_reload: data.force_reload,
              required_bidding_amount: data.required_bidding_amount
            };

            this.loading = false;
          },
          error: () => {
            this.error = 'Unable to load event configuration.';
            this.loading = false;
          }
        });
      },
      error: () => {
        this.error = 'Unable to load startups.';
        this.loading = false;
      }
    });
  }

saveSettings(): void {
  this.saving = true;
  this.error = '';
  this.success = '';

  const selectedStartupId =
    this.eventControl.current_startup === null ||
    this.eventControl.current_startup === ''
      ? null
      : Number(this.eventControl.current_startup);

  const payload = {
    day: Number(this.eventControl.day),
    current_startup: selectedStartupId,
    scene: Number(this.eventControl.scene),
    allow_bids: Boolean(this.eventControl.allow_bids),
    required_bidding_amount: Number(
      this.eventControl.required_bidding_amount
    )
  };

  console.log('Sending event configuration:', payload);

  this.adminService.updateEventControl(payload).subscribe({
    next: () => {

      // Read the configuration back from Django.
      this.adminService.getEventControl().subscribe({
        next: data => {
          this.saving = false;

          this.eventControl.current_startup =
            data.current_startup;

          console.log('Saved event configuration:', data);

          if (
            Number(data.current_startup) !==
            Number(selectedStartupId)
          ) {
            this.error =
              'Startup selection was not saved correctly.';
            return;
          }

          this.success =
            'Event configuration updated successfully.';
        },

        error: err => {
          this.saving = false;
          this.error =
            'Saved, but unable to verify the configuration.';
          console.error(err);
        }
      });

    },

    error: err => {
      this.saving = false;
      this.error =
        err.error?.error ||
        'Unable to update event configuration.';

      console.error('Update failed:', err);
    }
  });
}

  toggleBidding(): void {
    this.eventControl.allow_bids = !this.eventControl.allow_bids;
    this.saveSettings();
  }

  forceReload(): void {
    this.saving = true;

    this.adminService.updateEventControl({
      force_reload: true
    }).subscribe({
      next: () => {
        this.saving = false;
        this.success = 'Reload signal sent successfully.';
      },
      error: () => {
        this.saving = false;
        this.error = 'Unable to send reload signal.';
      }
    });
  }
}