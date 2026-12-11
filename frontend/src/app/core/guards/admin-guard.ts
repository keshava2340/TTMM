import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { catchError, map, of } from 'rxjs';
import { environment } from '../../../environments/environment';

export const adminGuard: CanActivateFn = () => {

  const router = inject(Router);
  const http = inject(HttpClient);

  const token = localStorage.getItem('ttmm_access');

  if (!token) {
    return router.createUrlTree(['/admin-login']);
  }

  const headers = new HttpHeaders({
    Authorization: `Bearer ${token}`
  });

  return http.get(
    `${environment.apiUrl}admin/dashboard`,
    { headers }
  ).pipe(
    map(() => true),
    catchError(() => {
      return of(router.createUrlTree(['/admin-login']));
    })
  );
};