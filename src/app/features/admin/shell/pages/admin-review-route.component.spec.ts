import { SupabaseAdminProvider } from '../../../../core/services/auth/supabase-admin-provider';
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
  it.each([
    '/auth/verify-2fa',
    '/admin/system/health-monitoring',
    '/users/restrictions',
    '/moderation/investigation/opaque-case',
    '/moderation/cases/learning/11111111-1111-4111-8111-111111111111',
    '/moderation/cases/hobbies/11111111-1111-4111-8111-111111111111',
  ])('keeps the registered destination %s behind its existing guard', async (url) => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    await RouterTestingHarness.create(url);
    expect(TestBed.inject(Router).url).toBe('/auth/login');
  });

  it('resolves the restrictions entry before the generic user ID route', () => {
    const restrictions = routes.findIndex((route) => route.path === 'users/restrictions');
    const generic = routes.findIndex((route) => route.path === 'users/:id');
    expect(restrictions).toBeGreaterThan(-1);
    expect(restrictions).toBeLessThan(generic);
    expect(routes[restrictions].data?.['requiresResource']).toBe(true);
  });

  it.each([
    ['learning', 'moderation/cases/learning', 'moderation/cases/learning/:id'],
    ['hobbies', 'moderation/cases/hobbies', 'moderation/cases/hobbies/:id'],
  ] as const)(
    'defines %s case lookup and details behind exact scoped permissions',
    (module, lookupPath, detailPath) => {
      for (const path of [lookupPath, detailPath]) {
        const route = routes.find((item) => item.path === path);
        expect(route?.canActivate).toHaveLength(2);
        expect(route?.data).toMatchObject({
          permission: 'moderation.case.read',
          module,
          moduleScope: module,
        });
      }
      expect(routes.find((item) => item.path === detailPath)?.data?.['screen']).toBe('AD14');
    },
  );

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

  it.each([true, false])(
    'keeps the dedicated health route protected with deployment opt-in %s',
    async (enabled) => {
      const readReview = vi.fn(async () => ({
        kind: 'ready',
        health: {
          checkedAtUtc: '2026-12-07T03:10:00Z',
          modules: ['learning', 'hobbies', 'social'],
        },
      }));
      const url = '/admin/system/health-monitoring';
      const healthRoutes = routes.map((route) =>
        route.path === url.slice(1)
          ? { ...route, loadComponent: undefined, component: AdminReviewRouteComponent }
          : route,
      );
      const session = {
        subject: 'subject',
        sessionId: 'session',
        expiresAt: Date.now() + 60000,
        grants: [{ permission: 'system.health.read' }],
      };
      TestBed.configureTestingModule({
        providers: [
          provideRouter(healthRoutes),
          {
            provide: SessionBoundary,
            useValue: {
              state: signal({ status: 'authenticated', session }),
              hasSession: () => true,
              allowsRoute: (path: string) => path === url.slice(1),
              revalidate: async () => true,
            },
          },
          { provide: SupabaseAdminProvider, useValue: { readReview, readEnabled: () => enabled } },
        ],
      });
      const harness = await RouterTestingHarness.create(url);
      await harness.fixture.whenStable();
      harness.detectChanges();
      expect(TestBed.inject(Router).url).toBe(url);
      expect(harness.routeNativeElement?.textContent).toContain('System Health Summary');
      expect(harness.routeNativeElement?.textContent).toContain(
        enabled ? 'Module inventory' : 'has not enabled',
      );
      expect(readReview).toHaveBeenCalledTimes(enabled ? 1 : 0);
    },
  );
});
