import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { RestrictionsComponent } from './restrictions.component';
import { AD06_FIXTURE } from '../../../../../../../tests/fixtures/ad06.fixture';
describe('AD06 canonical presentation without operational authority', () => {
  function setup(view: any = AD06_FIXTURE) {
    const f = TestBed.createComponent(RestrictionsComponent);
    f.componentRef.setInput('view', view);
    f.detectChanges();
    return f;
  }
  it('renders its canonical journey and reuses the approved shell', () => {
    const f = setup();
    expect(f.nativeElement.querySelector('h1').textContent).toBe(
      'Administrative Sanctions & Restrictions',
    );
    expect(f.nativeElement.querySelectorAll('app-admin-shell')).toHaveLength(1);
  });
  it.each(['unavailable', 'loading', 'empty', 'denied', 'error', 'not-found'])(
    'suppresses business data in %s state',
    (status) => {
      const f = setup({ ...AD06_FIXTURE, status });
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
