import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { RewardLedgerComponent } from './reward-ledger.component';
import { AD20_FIXTURE } from '../../../../../../../tests/fixtures/ad20.fixture';
describe('Confirmed Flight Points presentation, never a reward engine', () => {
  function setup() {
    const f = TestBed.createComponent(RewardLedgerComponent);
    f.componentRef.setInput('view', AD20_FIXTURE);
    f.detectChanges();
    return f;
  }
  it.each(['+5 FP', '+10 FP', '15 FP Total'])(
    'shows the retained %s rule without granting a reward',
    (rule) => {
      const f = setup();
      const before = JSON.stringify(f.componentInstance.view());
      expect(f.nativeElement.textContent).toContain(rule);
      f.componentInstance.openReview('Reversal', f.componentInstance.visibleRows()[0].id);
      expect(JSON.stringify(f.componentInstance.view())).toBe(before);
    },
  );
  it('distinguishes missing telemetry from an explicit server-presented zero', () => {
    const f = setup();
    expect(f.componentInstance.text('f15')).toBe('Unavailable');
    f.componentRef.setInput('view', {
      ...AD20_FIXTURE,
      data: { ...AD20_FIXTURE.data!, fields: { f15: { value: '0' } } },
    });
    f.detectChanges();
    expect(f.componentInstance.text('f15')).toBe('0');
    expect(f.nativeElement.querySelector('.kpi-val').textContent).toContain('0');
  });
  it('requires Hobbies scope and rejects other-module reward rows', () => {
    const f = setup();
    f.componentRef.setInput('view', {
      ...AD20_FIXTURE,
      data: { ...AD20_FIXTURE.data!, authorizedModules: ['learning'] },
    });
    f.detectChanges();
    expect(f.componentInstance.view()).toEqual({ status: 'denied' });
  });
  it('explains camera, distance, accuracy, freshness, eligibility and zero additional awards', () => {
    const f = setup();
    const text = f.nativeElement.textContent;
    for (const rule of [
      'one fresh in-app camera photo',
      'No gallery substitute',
      '100m',
      '30m',
      'two minutes',
      'zero additional points',
      'ultimately approved',
    ])
      expect(text).toContain(rule);
    expect(text).toContain('cannot guarantee prevention of GPS spoofing');
  });
});
