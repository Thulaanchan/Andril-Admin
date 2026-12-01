import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { ReportDetailsComponent } from './report-details.component';
import { AD14_FIXTURE } from '../../../../../../../tests/fixtures/ad14.fixture';
describe('AD14 minimized investigation across case modules', () => {
  it('does not preserve denied source evidence in DOM, tooltips, notes or chronology', () => {
    const f = TestBed.createComponent(ReportDetailsComponent);
    const view = structuredClone(AD14_FIXTURE);
    for (const key of Object.keys(view.data!.fields))
      (view.data!.fields as any)[key] = { value: 'PRIVATE-CONTEXT-CANARY', disclosure: 'derived' };
    f.componentRef.setInput('view', view);
    f.detectChanges();
    const html = f.nativeElement.outerHTML;
    for (const secret of ['PRIVATE-CONTEXT-CANARY', 'SocialUser_942', '$200', '7f83b1', '10:35:12'])
      expect(html).not.toContain(secret);
    expect(JSON.stringify(f.componentInstance.minimized())).not.toContain('PRIVATE-CONTEXT-CANARY');
    expect([...f.nativeElement.querySelectorAll('textarea')].every((e: any) => !e.value)).toBe(
      true,
    );
  });
  it('renders a supplied Learning case with no unrelated Social fallback', () => {
    const f = TestBed.createComponent(ReportDetailsComponent);
    f.componentRef.setInput('view', {
      ...AD14_FIXTURE,
      data: {
        ...AD14_FIXTURE.data,
        resourceId: 'learning-case',
        resourceModule: 'learning',
        authorizedModules: ['learning'],
      },
    });
    f.componentRef.setInput('resourceId', 'learning-case');
    f.detectChanges();
    expect(f.componentInstance.caseModuleLabel()).toBe('Learning');
    expect(f.nativeElement.querySelector('.h-screen')).toBeTruthy();
    expect(f.nativeElement.outerHTML).not.toContain('SocialUser_942');
  });
});
