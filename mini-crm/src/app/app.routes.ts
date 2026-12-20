import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './guards/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./components/auth/login/login').then((m) => m.Login),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () => import('./components/auth/register/register').then((m) => m.Register),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./components/companies/company-list/company-list').then((m) => m.CompanyList),
  },
  {
    path: 'companies/new',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./components/companies/company-new/company-new').then((m) => m.CompanyNew),
  },
  { path: '**', redirectTo: '' },
];
