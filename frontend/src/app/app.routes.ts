import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth-guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: '/public',
    pathMatch: 'full'
  },
  {
    path: 'public',
    loadComponent: () =>
      import('./features/public/public.component').then(m => m.PublicComponent)
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login').then(m => m.LoginComponent)
  },
  {
    path: 'investor',
    loadComponent: () =>
      import('./features/investor/investor').then(m => m.InvestorComponent),
    canActivate: [authGuard]
  },
  {
    path: '**',
    redirectTo: '/public'
  }
];