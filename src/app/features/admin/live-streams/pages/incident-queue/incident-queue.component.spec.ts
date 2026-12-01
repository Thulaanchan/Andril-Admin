import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { IncidentQueueComponent } from './incident-queue.component';
import { AD17_FIXTURE } from '../../../../../../../tests/fixtures/ad17.fixture';
describe('AD17 canonical safe presentation', () => {
  function setup(view: any = AD17_FIXTURE) {
    const f = TestBed.createComponent(IncidentQueueComponent);
    f.componentRef.setInput('view', view);
    f.detectChanges();
    return f;
  }
  it('renders its canonical heading and exactly one approved shell', () => {
    const f = setup();
    expect(f.nativeElement.querySelector('h1').textContent).toBe(
      'Chat & Live-Stream Moderation Console',
    );
    expect(f.nativeElement.querySelectorAll('app-admin-shell')).toHaveLength(1);
    expect(f.nativeElement.querySelectorAll('.kpi-card')).toHaveLength(4);
    expect(f.nativeElement.querySelector('.governance-banner').textContent).toContain(
      'Privacy & Surveillance Prohibition',
    );
    expect(f.nativeElement.querySelector('.governance-banner').textContent).toContain(
      'Section 03 & 08 Safeguards',
    );
  });
  it.each(['loading', 'empty', 'unavailable', 'denied', 'error', 'not-found'])(
    'drops every private input field before storing %s state',
    (status) => {
      const f = setup({
        status,
        data: {
          ...AD17_FIXTURE.data,
          notes: 'I-FIX01-PRIVATE-NOTES',
          fields: { private: { value: 'I-FIX01-PRIVATE-EXCERPT' } },
        },
      });
      expect(f.nativeElement.querySelector('.h-screen')).toBeNull();
      expect(JSON.stringify(f.componentInstance.view())).not.toContain('I-FIX01-PRIVATE');
      expect(f.nativeElement.outerHTML).not.toContain('I-FIX01-PRIVATE');
    },
  );
  it('does not fall back on an unknown resource', () => {
    const f = setup();
    f.componentRef.setInput('resourceId', 'unknown-case');
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('Resource not found');
    expect(f.nativeElement.querySelector('.h-screen')).toBeNull();
  });
  it('rejects a snapshot for a different screen', () => {
    const f = setup({ ...AD17_FIXTURE, data: { ...AD17_FIXTURE.data, screen: 'unknown-screen' } });
    expect(f.nativeElement.querySelector('.h-screen')).toBeNull();
    expect(f.componentInstance.view().data).toBeUndefined();
  });
  it('opens a read-only confirmation and clears its context when authorization is lost', () => {
    const f = setup();
    f.componentInstance.openReview('Human review', 'selected-case');
    f.detectChanges();
    expect(
      [...f.nativeElement.querySelectorAll('button')].find(
        (b: any) => b.textContent === 'Confirm unavailable',
      ).disabled,
    ).toBe(true);
    f.componentRef.setInput('view', { status: 'denied' });
    f.detectChanges();
    expect(f.componentInstance.reviewOpen()).toBe(false);
    expect(f.componentInstance.reviewResource()).toBe('');
    expect(f.componentInstance.view().data).toBeUndefined();
  });
});
