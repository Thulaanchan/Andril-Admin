import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionBoundary } from '../state/session/session-boundary';
export const authenticatedGuard: CanActivateFn = () =>
  inject(SessionBoundary).hasSession() || inject(Router).parseUrl('/auth/login');
export const verificationGuard: CanActivateFn = () =>
  inject(SessionBoundary).hasChallenge() || inject(Router).parseUrl('/auth/login');
export const permissionGuard: CanActivateFn = (route) =>
  inject(SessionBoundary).allows(route.data['permission'], route.data['module']) ||
  inject(Router).parseUrl('/auth/access-denied');
// Business integrations remain unavailable even when a future provider resolves a session.
export const businessUnavailableGuard: CanActivateFn = () =>
  inject(Router).parseUrl('/service-unavailable');
