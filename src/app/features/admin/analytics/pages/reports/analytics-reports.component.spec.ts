import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, it, expect } from 'vitest';
import { AnalyticsReportsComponent } from './analytics-reports.component';
import { AD24_PRIVATE_VIEW } from '../../../../../../../tests/fixtures/notifications-analytics-support.fixture';

describe('AD24 analytics review presentation', () => {
  function setup(view: any = { status: 'unavailable' }) {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(AnalyticsReportsComponent);
    fixture.componentRef.setInput('view', view);
    fixture.detectChanges();
    return fixture;
  }

  it('renders four unavailable metrics, only three product modules and five reference domains', () => {
    const fixture = setup();
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('Executive Analytics');
    expect(fixture.nativeElement.querySelectorAll('.kpi-card')).toHaveLength(4);
    expect(fixture.nativeElement.querySelectorAll('.module-row')).toHaveLength(3);
    expect(
      [...fixture.nativeElement.querySelectorAll('.distribution-list .module-row')].map(
        (row: HTMLElement) => row.textContent.trim().split('Unavailable')[0].trim(),
      ),
    ).toEqual(['Learning', 'Hobbies', 'Social']);
    expect(fixture.nativeElement.querySelectorAll('tbody tr')).toHaveLength(5);
    expect(fixture.nativeElement.textContent).not.toContain('Admin module');
    expect(fixture.nativeElement.querySelector('.chart-empty').textContent).toContain(
      'Trend unavailable',
    );
    expect(fixture.nativeElement.querySelector('.chart-empty svg')).toBeNull();
  });

  it('distinguishes unavailable metrics from an explicit zero and drops private aggregates', () => {
    const fixture = setup(AD24_PRIVATE_VIEW);
    expect(fixture.componentInstance.view()).toEqual({ status: 'unavailable' });
    expect(fixture.nativeElement.outerHTML).not.toContain('K-FIX-PRIVATE');
    expect(fixture.nativeElement.textContent).not.toMatch(/\b0\b/);
    expect(fixture.nativeElement.textContent).toContain('Unavailable');
  });

  it('keeps report export, domain inspection and data filters disabled', () => {
    const fixture = setup();
    expect(
      [...fixture.nativeElement.querySelectorAll('.analytics-screen button')].every(
        (button: HTMLButtonElement) => button.disabled,
      ),
    ).toBe(true);
    expect(
      [
        ...fixture.nativeElement.querySelectorAll(
          '.analytics-screen input,.analytics-screen select',
        ),
      ].every((control: HTMLInputElement) => control.disabled),
    ).toBe(true);
  });

  it.each(['loading', 'empty', 'unavailable', 'denied', 'error', 'not-found'])(
    'shows an accessible %s reporting state without a fabricated chart',
    (status) => {
      const fixture = setup({ status });
      expect(fixture.nativeElement.querySelector('[role="status"]')).toBeTruthy();
      expect(fixture.nativeElement.querySelector('.chart-empty svg')).toBeNull();
    },
  );
});
