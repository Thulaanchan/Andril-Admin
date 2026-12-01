import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { ZonesComponent } from './zones.component';
import { AD11_FIXTURE } from '../../../../../../../tests/fixtures/ad11.fixture';
describe('AD11 canonical presentation without operational authority', () => {
  function setup(view: any = AD11_FIXTURE) {
    const f = TestBed.createComponent(ZonesComponent);
    f.componentRef.setInput('view', view);
    f.detectChanges();
    return f;
  }
  it('renders its canonical journey and reuses the approved shell', () => {
    const f = setup();
    expect(f.nativeElement.querySelector('h1').textContent).toBe('Social Moderation Console');
    expect(f.nativeElement.querySelectorAll('app-admin-shell')).toHaveLength(1);
  });
  it.each(['unavailable', 'loading', 'empty', 'denied', 'error', 'not-found'])(
    'suppresses business data in %s state',
    (status) => {
      const f = setup({ ...AD11_FIXTURE, status });
      expect(f.nativeElement.querySelector('.h-screen')).toBeNull();
      expect(f.nativeElement.textContent).not.toContain('account@example.invalid');
      expect(f.nativeElement.querySelector('[role=status]')).toBeTruthy();
    },
  );
  it('never falls back to a different resource', () => {
    const f = setup();
    f.componentRef.setInput('resourceId', 'unknown-resource');
    f.detectChanges();
    expect(f.nativeElement.querySelector('.h-screen')).toBeNull();
    expect(f.nativeElement.textContent).toContain('Resource not found');
  });
  it('denies administrative confirmation and clears its context on invalidation', () => {
    const f = setup();
    f.componentInstance.openReview('Review', 'resource-one');
    f.detectChanges();
    const confirm = [...f.nativeElement.querySelectorAll('button')].find(
      (b: any) => b.textContent === 'Confirm unavailable',
    ) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    f.componentRef.setInput('view', { status: 'denied' });
    f.detectChanges();
    expect(f.componentInstance.reviewOpen()).toBe(false);
    expect(f.componentInstance.reviewResource()).toBe('');
  });
});
