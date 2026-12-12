import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { describe, it, expect, vi } from 'vitest';
import { routes } from '../../../app.routes';
import { SessionBoundary } from '../../../core/state/session/session-boundary';
describe('Explicit errors and route ordering', () => {
  it('places the genuine not-found fallback after all explicit routes', () => {
    expect(routes.at(-1)?.path).toBe('**');
    expect(routes.findIndex((route) => route.path === 'service-unavailable')).toBeLessThan(
      routes.length - 1,
    );
  });
  it.each([
    ['/unknown/deep/path', 'Page not found'],
    ['/auth/access-denied', 'Administrative access denied'],
    ['/service-unavailable', 'Admin service unavailable'],
    ['/session-expired', 'Session expired'],
  ])('renders %s explicitly', async (url, heading) => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const h = await RouterTestingHarness.create(url);
    expect(h.routeNativeElement?.querySelector('h1')?.textContent).toBe(heading);
    expect(h.routeNativeElement?.querySelector('app-admin-shell')).toBeNull();
  });
  it('still denies normal direct dashboard and verification navigation', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const h = await RouterTestingHarness.create('/dashboard');
    expect(TestBed.inject(Router).url).toBe('/auth/login');
    await h.navigateByUrl('/auth/verification');
    expect(TestBed.inject(Router).url).toBe('/auth/login');
  });
  it('keeps businessUnavailableGuard effective for routes without a supported adapter', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        { provide: SessionBoundary, useValue: { hasSession: () => true, revalidate: async () => true } },
      ],
    });
    const h = await RouterTestingHarness.create('/users');
    expect(TestBed.inject(Router).url).toBe('/service-unavailable');
    expect(h.routeNativeElement?.querySelector('h1')?.textContent).toBe(
      'Admin service unavailable',
    );
    expect(h.routeNativeElement?.querySelector('app-admin-shell')).toBeNull();
  });

  it('denies the dashboard when health permission is missing', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        {
          provide: SessionBoundary,
          useValue: {
            hasSession: () => true,
            revalidate: async () => true,
            allows: () => false,
            allowsRoute: () => false,
          },
        },
      ],
    });
    await RouterTestingHarness.create('/dashboard');
    expect(TestBed.inject(Router).url).toBe('/auth/access-denied');
  });

  it.each(['/modules', '/users/11111111-1111-4111-8111-111111111111'])(
    'requires authentication before opening %s',
    async (url) => {
      TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
      await RouterTestingHarness.create(url);
      expect(TestBed.inject(Router).url).toBe('/auth/login');
    },
  );

  it.each([
    ['/dashboard', 'system.health.read', undefined, 'hobbies'],
    ['/modules', 'learning.catalogue.publish', 'learning', 'social'],
    ['/users/11111111-1111-4111-8111-111111111111', 'users.standing.read', undefined, 'learning'],
  ])('denies %s when the route grant is scoped incorrectly', async (url, permission, module, wrongModule) => {
    const allows = vi.fn((key: string, scope?: string) => key === permission && scope === wrongModule);
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        {
          provide: SessionBoundary,
          useValue: {
            hasSession: () => true,
            revalidate: async () => true,
            allowsRoute: () => true,
            allows,
          },
        },
      ],
    });
    await RouterTestingHarness.create(url);
    expect(allows).toHaveBeenCalledWith(permission, module);
    expect(TestBed.inject(Router).url).toBe('/auth/access-denied');
  });
});
