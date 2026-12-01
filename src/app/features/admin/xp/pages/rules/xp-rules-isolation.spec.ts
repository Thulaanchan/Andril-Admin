import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { XpRulesComponent } from './xp-rules.component';
import { AD19_FIXTURE } from '../../../../../../../tests/fixtures/ad19.fixture';
describe('XP scope, rule approval and economy separation', () => {
  it.each(['learning', 'hobbies', 'social'])(
    'keeps %s cards, achievements and records separate',
    (module) => {
      const f = TestBed.createComponent(XpRulesComponent);
      f.componentRef.setInput('view', {
        ...AD19_FIXTURE,
        data: { ...AD19_FIXTURE.data!, authorizedModules: [module] },
      });
      f.detectChanges();
      expect(f.nativeElement.querySelectorAll('.module-card')).toHaveLength(1);
      expect(f.componentInstance.view().data?.rows.every((r) => r.module === module)).toBe(true);
    },
  );
  it('does not infer module XP from no module authority', () => {
    const f = TestBed.createComponent(XpRulesComponent);
    f.componentRef.setInput('view', {
      ...AD19_FIXTURE,
      data: { ...AD19_FIXTURE.data!, authorizedModules: [] },
    });
    f.detectChanges();
    expect(f.componentInstance.view()).toEqual({ status: 'denied' });
  });
  it('shows the honest unconfigured variant without enabling grants or formulas', () => {
    const f = TestBed.createComponent(XpRulesComponent);
    f.componentRef.setInput('view', AD19_FIXTURE);
    f.componentRef.setInput('policyStatusOnly', true);
    f.detectChanges();
    expect(f.nativeElement.querySelector('.full-policy-status')).toBeTruthy();
    expect(f.nativeElement.querySelector('table')).toBeNull();
    expect(f.nativeElement.textContent).toContain('No client-side awards');
  });
});
