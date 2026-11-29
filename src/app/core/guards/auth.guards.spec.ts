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
