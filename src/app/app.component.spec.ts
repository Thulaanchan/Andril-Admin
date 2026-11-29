import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { describe, it, expect } from 'vitest';
import { AppComponent } from './app.component';
import { routes } from './app.routes';
import { environment } from '../environments/environment';
describe('Fail-closed foundation', () => {
 it('renders the application root', async () => {
  TestBed.configureTestingModule({imports: [AppComponent], providers: [provideRouter(routes)]});
  const f = TestBed.createComponent(AppComponent); await f.whenStable();
  expect(f.nativeElement.querySelector('router-outlet')).toBeTruthy();
 });
 for (const url of ['/', '/auth/login', '/dashboard', '/users', '/unknown']) {
  it(`keeps ${url} unavailable without authentication`, async () => {
   TestBed.configureTestingModule({providers: [provideRouter(routes)]});
   const h = await RouterTestingHarness.create(url);
   expect(h.routeNativeElement?.querySelector('h1')?.textContent).toBe('Admin service unavailable');
   expect(h.routeNativeElement?.querySelector('input, form, button')).toBeNull();
  });
 }
 it('keeps authentication unavailable', () => expect(environment.authenticationAvailable).toBe(false));
});
