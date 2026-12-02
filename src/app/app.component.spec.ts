import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { describe, it, expect } from 'vitest';
import { AppComponent } from './app.component';
import { routes } from './app.routes';
import { environment } from '../environments/environment';
describe('Fail-closed authentication foundation', () => {
  it('renders the application root', async () => {
    TestBed.configureTestingModule({ imports: [AppComponent], providers: [provideRouter(routes)] });
    const f = TestBed.createComponent(AppComponent);
    await f.whenStable();
    expect(f.nativeElement.querySelector('router-outlet')).toBeTruthy();
  });
  for (const url of [
    '/',
    '/auth/login',
    '/dashboard',
    '/users',
    '/settings/roles-permissions',
    '/settings/system',
    '/security/audit-logs',
    '/security/profile',
    '/admin/system/health-monitoring',
    '/settings/backups',
    '/security/threat-monitoring',
    '/security/incidents',
    '/security/incidents/INC-2026-0017',
    '/settings/integrations',
    '/unknown',
  ]) {
    it(`keeps ${url} non-operational without authentication`, async () => {
      TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
      const h = await RouterTestingHarness.create(url);
      if (url === '/unknown') {
        expect(h.routeNativeElement?.querySelector('h1')?.textContent).toBe('Page not found');
      } else {
        expect(h.routeNativeElement?.querySelector('h2')?.textContent).toBe('Admin Login');
        expect(h.routeNativeElement?.querySelector('fieldset')?.disabled).toBe(true);
      }
    });
  }
  it('keeps authentication unavailable', () =>
    expect(environment.authenticationAvailable).toBe(false));
  it('denies ordinary navigation to verification and nested users URLs', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const h = await RouterTestingHarness.create('/auth/verification');
    expect(TestBed.inject(Router).url).toBe('/auth/login');
    await h.navigateByUrl('/users/private/details');
    expect(TestBed.inject(Router).url).toBe('/auth/login');
  });
});
