import { SessionBoundary } from '../state/session/session-boundary';
import { TestBed } from '@angular/core/testing';
import {
  provideRouter,
  UrlTree,
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
} from '@angular/router';
import { describe, expect, it } from 'vitest';
import { BackendEndpoint } from '../api/backend-endpoint';
import {
  adminAiSafetyReviewGuard,
  authenticatedGuard,
  verificationGuard,
  permissionGuard,
  businessUnavailableGuard,
  moderationCaseQueueGuard,
} from './auth.guards';
describe('Admin guard boundaries', () => {
  it('keeps Social case routes unavailable unless the queue is enabled and the backend is healthy', () => {
    const endpoint = { healthVerified: false, adminBrowserConfig: { moderationCaseQueueEnabled: false } };
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: BackendEndpoint, useValue: endpoint }],
    });
    const run = () => TestBed.runInInjectionContext(() =>
      moderationCaseQueueGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
    expect(run().toString()).toBe('/service-unavailable');
    endpoint.healthVerified = true;
    expect(run().toString()).toBe('/service-unavailable');
    endpoint.adminBrowserConfig.moderationCaseQueueEnabled = true;
    expect(run()).toBe(true);
  });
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

  it('keeps AD15 and AD16 routes closed without healthy deployment opt-in and scoped grants', () => {
    const endpoint = { healthVerified: false, adminBrowserConfig: { aiSafetyReviewEnabled: false } };
    const session = {
      hasSession: () => true,
      allowsRoute: (path: string) => path === 'ai-safety/:id',
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: SessionBoundary, useValue: session },
        { provide: BackendEndpoint, useValue: endpoint },
      ],
    });
    const deniedTree = TestBed.runInInjectionContext(() => adminAiSafetyReviewGuard(
      { routeConfig: { path: 'ai-safety/:id' } } as ActivatedRouteSnapshot,
      {} as RouterStateSnapshot,
    ));
    expect(deniedTree instanceof UrlTree).toBe(true);
    endpoint.healthVerified = true;
    endpoint.adminBrowserConfig.aiSafetyReviewEnabled = true;
    const allowed = TestBed.runInInjectionContext(() => adminAiSafetyReviewGuard(
      { routeConfig: { path: 'ai-safety/:id' } } as ActivatedRouteSnapshot,
      {} as RouterStateSnapshot,
    ));
    expect(allowed).toBe(true);
    const wrongRoute = TestBed.runInInjectionContext(() => adminAiSafetyReviewGuard(
      { routeConfig: { path: 'ai-safety/:id/review' } } as ActivatedRouteSnapshot,
      {} as RouterStateSnapshot,
    ));
    expect(wrongRoute instanceof UrlTree).toBe(true);
  });
});
