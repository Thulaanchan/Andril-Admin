import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, it, expect } from 'vitest';
import { NotificationsConsoleComponent } from './notifications-console.component';
import { AD23_PRIVATE_VIEW } from '../../../../../../../tests/fixtures/notifications-analytics-support.fixture';

describe('AD23 notification review presentation', () => {
  function setup(view: any = { status: 'unavailable' }) {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(NotificationsConsoleComponent);
    fixture.componentRef.setInput('view', view);
    fixture.detectChanges();
    return fixture;
  }

  it('retains the canonical heading, four unavailable metrics and registry columns', () => {
    const fixture = setup();
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain(
      'Notifications Management Console',
    );
    expect(fixture.nativeElement.querySelectorAll('.kpi-card')).toHaveLength(4);
    expect(fixture.nativeElement.querySelectorAll('thead th')).toHaveLength(7);
    expect(fixture.nativeElement.textContent).toContain('T-7 and T-1');
    expect(fixture.nativeElement.textContent).toContain('Not reported as zero');
  });

  it('removes private notification payloads and recipient identities before state and DOM', () => {
    const fixture = setup(AD23_PRIVATE_VIEW);
    expect(fixture.componentInstance.view()).toEqual({ status: 'unavailable' });
    expect(fixture.nativeElement.outerHTML).not.toContain('K-FIX-PRIVATE');
    expect(fixture.nativeElement.textContent).not.toContain('TEST-K-NOTICE');
  });

  it.each(['loading', 'empty', 'unavailable', 'denied', 'error', 'not-found'])(
    'presents %s without fabricated notice rows',
    (status) => {
      const fixture = setup({ status, privateMessage: 'K-FIX-PRIVATE-STATUS' });
      expect(fixture.nativeElement.querySelectorAll('tbody tr')).toHaveLength(1);
      expect(fixture.nativeElement.outerHTML).not.toContain('K-FIX-PRIVATE');
    },
  );

  it('keeps composition and dispatch unavailable while the preview dialog is safe and accessible', () => {
    const fixture = setup();
    const buttons = [...fixture.nativeElement.querySelectorAll('button')] as HTMLButtonElement[];
    expect(buttons.find((button) => button.textContent.includes('Compose'))?.disabled).toBe(true);
    expect(buttons.find((button) => button.textContent.includes('Preview policy'))?.disabled).toBe(
      false,
    );
    fixture.componentInstance.previewOpen.set(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('dialog[open]').textContent).toContain(
      'No authorized',
    );
    expect(fixture.nativeElement.textContent).not.toContain('Sent successfully');
  });
});
