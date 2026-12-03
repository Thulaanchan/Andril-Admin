import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { SessionBoundary } from '../../../../core/state/session/session-boundary';
import { describe, it, expect, vi } from 'vitest';
import { AdminShellComponent } from './admin-shell.component';
import { ADMIN_NAVIGATION } from '../components/sidebar/sidebar.component';
describe('Canonical shell presentation', () => {
  function setup() {
    const f = TestBed.createComponent(AdminShellComponent);
    f.detectChanges();
    return f;
  }
  it('renders the three canonical navigation groups and local branding', () => {
    const f = setup();
    expect(
      [...f.nativeElement.querySelectorAll('.section-label')].map((n: any) => n.textContent.trim()),
    ).toEqual(['Core Operations', 'Finance & Rewards', 'Governance']);
    expect(f.nativeElement.querySelector('.header-logo').getAttribute('src')).toBe(
      'brand/andril_logo_crop.png',
    );
    expect(f.nativeElement.querySelector('header')).toBeTruthy();
    expect(f.nativeElement.querySelector('aside')).toBeTruthy();
  });
  it('links the verified read-only destinations and keeps unsupported navigation disabled', () => {
    const f = setup();
    expect(f.nativeElement.querySelectorAll('.nav-item')).toHaveLength(23);
    expect(
      [...f.nativeElement.querySelectorAll('button.nav-item')].every((n: any) => n.disabled),
    ).toBe(true);
    expect(
      [...f.nativeElement.querySelectorAll('a.nav-item[href]')].map((n: HTMLAnchorElement) =>
        n.getAttribute('href'),
      ),
    ).toEqual([
      '/security/threat-monitoring',
      '/security/incidents',
      '/security/audit-logs',
      '/settings/roles-permissions',
      '/settings/system',
      '/admin/system/health-monitoring',
      '/settings/backups',
      '/settings/integrations',
      '/security/profile',
    ]);
    expect(f.nativeElement.querySelector('[aria-current=page]')).toBeTruthy();
  });
  it('honors presentation visibility without inventing permissions', () => {
    const f = setup();
    f.componentRef.setInput(
      'navigation',
      ADMIN_NAVIGATION.map((item) => ({ ...item, visible: item.id !== 'users' })),
    );
    f.detectChanges();
    expect(f.nativeElement.querySelectorAll('.nav-item')).toHaveLength(22);
    expect(f.nativeElement.querySelectorAll('a.nav-item[href]')).toHaveLength(9);
    expect(
      [...f.nativeElement.querySelectorAll('.nav-item')].some((n: any) =>
        n.textContent.includes('Users'),
      ),
    ).toBe(false);
  });
  it('does not fabricate a user, active session, operational counts or mock finance grants', () => {
    const f = setup();
    expect(f.nativeElement.textContent).toContain('No verified session');
    expect(f.nativeElement.textContent).not.toContain('Lucina');
    expect(f.nativeElement.textContent).not.toContain('Super Admin');
    expect(f.nativeElement.querySelectorAll('.nav-count')).toHaveLength(0);
    expect(f.nativeElement.textContent).not.toContain('MOCK');
  });
  it('provides skip navigation and named icon controls', () => {
    const f = setup();
    expect(f.nativeElement.querySelector('.skip-link').getAttribute('href')).toBe('#admin-content');
    expect(f.nativeElement.querySelector('main').getAttribute('tabindex')).toBe('-1');
    expect(f.nativeElement.querySelector('.help-button').getAttribute('aria-label')).toBe(
      'Open interface help',
    );
    expect(f.nativeElement.querySelector('input[type=search]').disabled).toBe(true);
  });
  it('clears the shared session before notifying the page and returning to login', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const logout = vi.spyOn(TestBed.inject(SessionBoundary), 'logout');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const f = setup();
    const spy = vi.fn();
    f.componentInstance.logoutRequested.subscribe(spy);
    const menu = f.nativeElement.querySelector('app-admin-user-menu');
    menu.querySelector('.btn-outline').click();
    expect(logout).toHaveBeenCalledOnce();
    expect(spy).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith('/auth/login', { replaceUrl: true });
  });
});
