import { TestBed } from '@angular/core/testing';
import { describe, it, expect, vi } from 'vitest';
import { DashboardOverviewComponent } from './dashboard-overview.component';
import { DASHBOARD_FIXTURE } from '../../../../../../../tests/fixtures/dashboard.fixture';
describe('AD03 presentation independent of authority', () => {
  function setup(view: any = { status: 'unavailable' }) {
    const f = TestBed.createComponent(DashboardOverviewComponent);
    f.componentRef.setInput('view', view);
    f.detectChanges();
    return f;
  }
  it('renders only canonical sections and a semantic heading hierarchy', () => {
    const f = setup(DASHBOARD_FIXTURE);
    expect(f.nativeElement.querySelector('h1').textContent).toBe('Operational Dashboard');
    expect(f.nativeElement.querySelectorAll('.kpi-card')).toHaveLength(4);
    expect(f.nativeElement.querySelectorAll('.panel-card')).toHaveLength(4);
    expect(f.nativeElement.querySelectorAll('.mod-summary-card')).toHaveLength(3);
    expect(f.nativeElement.textContent).not.toContain('Module Activity Share');
  });
  it('keeps unavailable metrics distinct from zero and contains no fixture data by default', () => {
    const f = setup();
    expect(
      [...f.nativeElement.querySelectorAll('.kpi-val')].every(
        (n: any) => n.textContent === 'Unavailable',
      ),
    ).toBe(true);
    expect(f.nativeElement.textContent).not.toContain('248,320');
    expect(f.nativeElement.textContent).not.toContain('$56,189');
    expect(f.nativeElement.querySelector('.chart-svg')).toBeNull();
    expect(f.nativeElement.querySelector('[role=status]')).toBeTruthy();
  });
  it('uses loading skeletons and a named loading announcement', () => {
    const f = setup({ status: 'loading' });
    expect(f.nativeElement.querySelectorAll('app-loading-skeleton').length).toBeGreaterThan(0);
    expect(f.nativeElement.querySelector('[role=status]').textContent).toContain('Loading');
  });
  it('renders empty module, review and audit states', () => {
    const f = setup({ status: 'empty' });
    expect(f.nativeElement.textContent).toContain('No module data available');
    expect(f.nativeElement.textContent).toContain('No review records available');
    expect(f.nativeElement.textContent).toContain('No audit records available');
  });
  it('permission denial suppresses all data and chart presentation', () => {
    const f = setup({ ...DASHBOARD_FIXTURE, status: 'denied' });
    expect(f.nativeElement.querySelector('app-permission-denied')).toBeTruthy();
    expect(f.nativeElement.querySelector('.kpi-grid')).toBeNull();
    expect(f.nativeElement.textContent).not.toContain('248,320');
  });
  it('keeps three product modules and independent FP and XP labels', () => {
    const f = setup(DASHBOARD_FIXTURE);
    expect(f.nativeElement.textContent).toContain('Social (18+)');
    expect(f.nativeElement.textContent).not.toContain('Dating');
    expect(f.nativeElement.textContent).toContain('Flight Points Ledger');
    expect(f.nativeElement.textContent).toContain('Independent XP Earned');
    expect(f.nativeElement.querySelector('svg[role=img]').getAttribute('aria-label')).toContain(
      'Aggregated',
    );
  });
  it('does not activate unsupported review/module actions or navigate to dossiers', () => {
    const f = setup(DASHBOARD_FIXTURE);
    for (const button of f.nativeElement.querySelectorAll(
      '.btn-sm-action,.mod-action-link,.text-action',
    ))
      expect(button.disabled).toBe(true);
    expect(f.nativeElement.querySelectorAll('a[href]')).toHaveLength(0);
  });
  it('refresh emits only explicitly enabled presentation intent', () => {
    const f = setup();
    const spy = vi.fn();
    f.componentInstance.refreshRequested.subscribe(spy);
    f.componentInstance.refresh();
    expect(spy).not.toHaveBeenCalled();
    f.componentRef.setInput('refreshEnabled', true);
    f.detectChanges();
    f.componentInstance.refresh();
    expect(spy).toHaveBeenCalledOnce();
  });
});

describe('AD03 authorized readiness presentation', () => {
  function setup(view: unknown, refreshEnabled = false) {
    const fixture = TestBed.createComponent(DashboardOverviewComponent);
    fixture.componentRef.setInput('readinessOnly', true);
    fixture.componentRef.setInput('refreshEnabled', refreshEnabled);
    fixture.componentRef.setInput('view', view);
    fixture.detectChanges();
    return fixture;
  }

  it('shows only runtime readiness, its UTC timestamp and module inventory', () => {
    const at = '2026-12-08T08:00:00Z';
    const fixture = setup(
      {
        ...DASHBOARD_FIXTURE,
        readiness: { checkedAtUtc: at, modules: ['social'], connectionString: 'private-host' },
      },
      true,
    );
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('time')?.getAttribute('datetime')).toBe(at);
    expect(root.querySelector('[role=status]')?.textContent).toContain('Ready');
    expect(root.textContent).toContain('Module inventory');
    expect(root.textContent).toContain('Social (18+)');
    expect(root.textContent).not.toContain('248,320');
    expect(root.textContent).not.toContain('private-host');
    expect(root.querySelector('.kpi-grid')).toBeNull();
    expect(root.querySelectorAll('button')).toHaveLength(1);
  });

  it.each([
    ['initial', 'Readiness has yet to be checked'],
    ['loading', 'Checking readiness'],
    ['empty', 'Current readiness is unknown'],
    ['expired', 'Session expired'],
    ['denied', 'Access to readiness was denied'],
    ['unavailable', 'The readiness service is unavailable'],
    ['invalid-response', 'The readiness response could not be verified'],
  ])('handles %s without displaying a previous timestamp or a ready badge', (status, message) => {
    const fixture = setup({
      status,
      readiness: { checkedAtUtc: '2026-12-08T08:00:00Z', modules: ['social'] },
    });
    const root = fixture.nativeElement as HTMLElement;
    expect(root.textContent).toContain(message);
    expect(root.querySelector('time')).toBeNull();
    expect(root.querySelector('app-status-badge')).toBeNull();
  });

  it('suppresses manual refresh while a check is in progress', () => {
    const fixture = setup({ status: 'loading' }, true);
    const refresh = vi.fn();
    fixture.componentInstance.refreshRequested.subscribe(refresh);
    fixture.componentInstance.refresh();
    expect(fixture.nativeElement.querySelector('button').disabled).toBe(true);
    expect(refresh).not.toHaveBeenCalled();
  });
});
