import { SessionBoundary } from '../state/session/session-boundary';
import { TestBed } from '@angular/core/testing';
import {
  provideRouter,
  UrlTree,
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
} from '@angular/router';
import { describe, expect, it } from 'vitest';
import {
  authenticatedGuard,
  verificationGuard,
  permissionGuard,
  businessUnavailableGuard,
} from './auth.guards';
describe('Admin guard boundaries', () => {
  it('uses the matched canonical route policy after current-session validation', async () => {
    const session = {
      hasSession: () => true,
      revalidate: async () => true,
      allowsRoute: (path: string) => path === 'admin/system/health-monitoring',
    };
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: SessionBoundary, useValue: session }],
    });
    const guard = (path: string) => TestBed.runInInjectionContext(() => authenticatedGuard(
      { routeConfig: { path } } as ActivatedRouteSnapshot, {} as RouterStateSnapshot,
    ));
    expect(await guard('admin/system/health-monitoring')).toBe(true);
    expect((await guard('security/audit-logs'))?.toString()).toBe('/auth/access-denied');
  });

  it('denies anonymous sessions, unverified challenges and unknown permission requirements', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const route = { data: {} } as ActivatedRouteSnapshot;
    const state = {} as RouterStateSnapshot;
    for (const guard of [
      authenticatedGuard,
      verificationGuard,
      permissionGuard,
      businessUnavailableGuard,
    ]) {
      const result = TestBed.runInInjectionContext(() => guard(route, state));
      expect(result instanceof UrlTree).toBe(true);
    }
  });
});
