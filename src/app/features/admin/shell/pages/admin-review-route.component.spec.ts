import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { describe, expect, it, vi } from 'vitest';
import { routes } from '../../../../app.routes';
import { AdminReviewRouteComponent } from './admin-review-route.component';
import {
  ADMIN_REVIEW_PROVIDER,
  ADMIN_REVIEW_REQUIREMENTS,
} from '../../../../core/api/adapters/admin-review-boundary';
import { SessionBoundary } from '../../../../core/state/session/session-boundary';
import { ReviewView } from '../../../../shared/components/review-presentation/review-view';

describe('integrated legacy review navigation', () => {
  it.each(['/auth/verify-2fa', '/users/restrictions', '/moderation/investigation/opaque-case'])(
    'keeps the registered destination %s behind its existing guard',
    async (url) => {
      TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
      await RouterTestingHarness.create(url);
      expect(TestBed.inject(Router).url).toBe('/auth/login');
    },
  );

  it('resolves the restrictions entry before the generic user ID route', () => {
    const restrictions = routes.findIndex((route) => route.path === 'users/restrictions');
    const generic = routes.findIndex((route) => route.path === 'users/:id');
    expect(restrictions).toBeGreaterThan(-1);
    expect(restrictions).toBeLessThan(generic);
    expect(routes[restrictions].data?.['requiresResource']).toBe(true);
  });

  it('uses the current exact incident and denies malformed and query-supplied resource IDs', async () => {
    const load = vi.fn(async (): Promise<ReviewView> => ({ status: 'unavailable' }));
    // Exercise routing and the real review boundary independently of lazy screen rendering.
    const incidentRoutes = routes.map((route) =>
      route.data?.['screen'] === 'AD37'
        ? { ...route, loadComponent: undefined, component: AdminReviewRouteComponent }
        : route,
    );
    TestBed.overrideComponent(AdminReviewRouteComponent, { set: { template: '' } });
    TestBed.configureTestingModule({
      providers: [
        provideRouter(incidentRoutes),
        {
          provide: SessionBoundary,
          useValue: {
            state: signal({ status: 'authenticated' }),
            hasSession: () => true,
            revalidate: async () => true,
            allows: () => true,
          },
        },
        { provide: ADMIN_REVIEW_PROVIDER, useValue: { available: true, load } },
        { provide: ADMIN_REVIEW_REQUIREMENTS, useValue: { AD37: { permission: 'test.read' } } },
      ],
    });
    const harness = await RouterTestingHarness.create('/security/incidents/first-case');
    expect(load).toHaveBeenLastCalledWith({ screen: 'AD37', resourceId: 'first-case' });
    await harness.navigateByUrl('/security/incidents/next-case');
    expect(load).toHaveBeenLastCalledWith({ screen: 'AD37', resourceId: 'next-case' });
    const count = load.mock.calls.length;
    await harness.navigateByUrl('/security/incidents/invalid%20id');
    expect(load).toHaveBeenCalledTimes(count);
    await harness.navigateByUrl('/security/incidents?case=unexpected-case');
    expect(load).toHaveBeenLastCalledWith({ screen: 'AD37' });
  });
});
