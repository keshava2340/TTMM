import { adminGuard } from './core/guards/admin-guard';
import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth-guard';
import { LiveScreen } from './features/live-screen/live-screen';

export const routes: Routes = [
  {
    path: 'screen',
    component: LiveScreen
  },
  {
    path: '',
    redirectTo: '/public',
    pathMatch: 'full'
  },
  {
    path: 'public',
    loadComponent: () =>
      import('./features/public/public.component')
        .then(m => m.PublicComponent)
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login')
        .then(m => m.LoginComponent)
  },
  {
    path: 'investor',
    loadComponent: () =>
      import('./features/investor/investor')
        .then(m => m.InvestorComponent),
    canActivate: [authGuard]
  },
  {
  path: 'admin-login',
  loadComponent: () =>
    import('./features/admin/auth/admin-login')
      .then(m => m.AdminLoginComponent)
},
{
  path: 'admin',
  loadComponent: () =>
    import('./features/admin/layout/admin-layout')
      .then(m => m.AdminLayoutComponent),
  canActivate: [adminGuard],
children: [
  {
    path: '',
    loadComponent: () =>
      import('./features/admin/dashboard/admin-dashboard')
        .then(m => m.AdminDashboard)
  },
  {
    path: 'investors',
    loadComponent: () =>
      import('./features/admin/investors/investors')
        .then(m => m.InvestorsComponent)
  },
  {
  path: 'startups',
  loadComponent: () =>
    import('./features/admin/startups/startups')
      .then(m => m.StartupsComponent)
  },
  {
  path: 'sessions',
  loadComponent: () =>
    import('./features/admin/sessions/sessions')
      .then(m => m.SessionsComponent)
  },
  {
  path: 'investments',
  loadComponent: () =>
    import('./features/admin/investments/investments')
      .then(m => m.InvestmentsComponent)
},
{
  path: 'event-control',
  loadComponent: () =>
    import('./features/admin/event-control/event-control')
      .then(m => m.EventControlComponent)
},
{
  path: 'reports',
  loadComponent: () =>
    import('./features/admin/reports/reports')
      .then(m => m.ReportsComponent)
},
{
  path: 'bid-history',
  loadComponent: () =>
    import('./features/admin/bid-history/bid-history')
      .then(m => m.BidHistoryComponent)
},
{
  path: 'settings',
  loadComponent: () =>
    import('./features/admin/settings/settings')
      .then(m => m.SettingsComponent)
},
]
},
  {
    path: '**',
    redirectTo: '/public'
  }
];