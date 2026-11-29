import { Routes } from '@angular/router';
import {
  authenticatedGuard,
  businessUnavailableGuard,
  verificationGuard,
} from './core/guards/auth.guards';
const unavailable = () =>
  import('./features/errors/service-unavailable-page/service-unavailable-page.component').then(
    (m) => m.ServiceUnavailablePageComponent,
  );
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'auth/login' },
  {
    path: 'auth/login',
    loadComponent: () =>
      import('./features/auth/pages/login/login-page.component').then((m) => m.LoginPageComponent),
    title: 'Admin Login | Andril',
  },
  {
    path: 'auth/verification',
    canActivate: [verificationGuard],
    loadComponent: () =>
      import('./features/auth/pages/verification/verification-route.component').then(
        (m) => m.VerificationRouteComponent,
      ),
    title: 'Security Verification | Andril',
  },
  {
    path: 'auth/access-denied',
    loadComponent: () =>
      import('./features/auth/pages/access-denied/access-denied-page.component').then(
        (m) => m.AccessDeniedPageComponent,
      ),
    title: 'Access denied | Andril',
  },
  {
    path: 'dashboard',
    canActivate: [authenticatedGuard, businessUnavailableGuard],
    loadComponent: unavailable,
  },
  {
    path: 'users',
    canActivate: [authenticatedGuard, businessUnavailableGuard],
    children: [{ path: '**', loadComponent: unavailable }],
  },
  {
    path: 'service-unavailable',
    loadComponent: unavailable,
    title: 'Service unavailable | Andril Admin',
  },
  { path: '**', loadComponent: unavailable, title: 'Service unavailable | Andril Admin' },
];
