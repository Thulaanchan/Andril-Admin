import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { describe, it, expect } from 'vitest';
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
});
