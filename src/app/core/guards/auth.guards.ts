import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionBoundary } from '../state/session/session-boundary';
export const authenticatedGuard: CanActivateFn = (route) => {
  const session = inject(SessionBoundary);
  const signIn = inject(Router).parseUrl('/auth/login');
  if (!session.hasSession()) return signIn;
  const denied = inject(Router).parseUrl('/auth/access-denied');
  return session.revalidate().then((current) => {
    if (!current || !session.hasSession()) return signIn;
    return (session.allowsRoute?.(route.routeConfig?.path ?? '') ?? true) || denied;
  });
};
export const verificationGuard: CanActivateFn = () =>
  inject(SessionBoundary).hasChallenge() || inject(Router).parseUrl('/auth/login');
export const permissionGuard: CanActivateFn = (route) => {
  const session = inject(SessionBoundary);
  const denied = inject(Router).parseUrl('/auth/access-denied');
  const { permission, module } = route.data;
  if (!session.allows(permission, module)) return denied;
  return session.revalidate().then((current) => (current && session.allows(permission, module)) || denied);
};
// Business integrations remain unavailable even when a future provider resolves a session.
export const businessUnavailableGuard: CanActivateFn = () =>
  inject(Router).parseUrl('/service-unavailable');
