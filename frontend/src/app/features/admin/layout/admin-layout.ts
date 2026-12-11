import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './admin-layout.html',
  styleUrl: './admin-layout.css'
})
export class AdminLayoutComponent {

  constructor(private router: Router) {}

  menuSections = [
    {
      title: 'OVERVIEW',
      items: [
        { label: 'Dashboard', icon: '▦', route: '/admin' }
      ]
    },
    {
  title: 'MANAGEMENT',
  items: [
    { label: 'Investors', icon: '♙', route: '/admin/investors' },
    { label: 'Startups', icon: '◈', route: '/admin/startups' },
    { label: 'Investments', icon: '₹', route: '/admin/investments' },
    { label: 'Sessions', icon: '◷', route: '/admin/sessions' }
  ]
},
    {
      title: 'EVENT OPERATIONS',
      items: [
        { label: 'Live Event Control', icon: '◉', route: '/admin/event-control' },
        { label: 'Bidding Management', icon: '⇄', route: '/admin/investments' }
      ]
    },
    {
      title: 'ANALYTICS',
      items: [
        { label: 'Reports', icon: '▤', route: '/admin/reports' },
        { label: 'Bid History', icon: '◷', route: '/admin/bid-history' }
      ]
    },
    {
      title: 'SYSTEM',
      items: [
        { label: 'Settings', icon: '⚙', route: '/admin/settings' }
      ]
    }
  ];

  logout(): void {
    localStorage.removeItem('ttmm_access');
    localStorage.removeItem('ttmm_refresh');
    this.router.navigate(['/admin-login']);
  }
}