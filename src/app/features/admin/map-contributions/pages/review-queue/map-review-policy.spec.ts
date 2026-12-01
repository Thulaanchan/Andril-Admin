import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { MapReviewQueueComponent } from './map-review-queue.component';
import { AD10_FIXTURE } from '../../../../../../../tests/fixtures/ad10.fixture';
describe('Map review and reward presentation', () => {
  function setup() {
    const f = TestBed.createComponent(MapReviewQueueComponent);
    f.componentRef.setInput('view', AD10_FIXTURE);
    f.detectChanges();
    return f;
  }
  it('presents confirmed bounds and additive rewards without claiming a committed result', () => {
    const f = setup();
    f.componentInstance.openReview('Review contribution', 'TEST-MAP-001');
    f.detectChanges();
    const text = f.nativeElement.textContent;
    for (const rule of [
      'Exactly one',
      'no gallery',
      '100m',
      '30m',
      'two minutes',
      '+5 Flight Points',
      '+10 Flight Points',
      '+15 Flight Points',
      'zero extra points',
      'GPS is not spoof-proof',
      'Committed ledger result: Unavailable',
    ])
      expect(text).toContain(rule);
    expect(f.nativeElement.querySelectorAll('input[type=file],canvas').length).toBe(0);
  });
  it('opening or dismissing review never changes reward data or contribution status', () => {
    const f = setup();
    const before = JSON.stringify(f.componentInstance.view());
    f.componentInstance.openReview('Approve', 'TEST-MAP-001');
    f.componentInstance.reviewOpen.set(false);
    expect(JSON.stringify(f.componentInstance.view())).toBe(before);
    expect(f.nativeElement.querySelector('app-modal button[disabled]')).toBeTruthy();
  });
  it('filters candidates and does not invent approved/rejected records', () => {
    const f = setup();
    f.componentInstance.selectedTab.set('First Explorer Candidates');
    expect(f.componentInstance.filteredRows()).toHaveLength(2);
    f.componentInstance.selectedTab.set('Approved Submissions');
    expect(f.componentInstance.filteredRows()).toHaveLength(0);
    f.componentInstance.selectedTab.set('Rejected');
    expect(f.componentInstance.filteredRows()).toHaveLength(0);
  });
  it('denies non-Hobbies scope without leaking attraction or contributor records', () => {
    const f = setup();
    f.componentRef.setInput('view', {
      ...AD10_FIXTURE,
      data: { ...AD10_FIXTURE.data, authorizedModules: ['learning'] },
    });
    f.detectChanges();
    expect(f.nativeElement.querySelector('.h-screen')).toBeNull();
  });
});
