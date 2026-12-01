import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { ClubsComponent } from './clubs.component';
import { AD09_FIXTURE } from '../../../../../../../tests/fixtures/ad09.fixture';
describe('AD09 resource and module isolation', () => {
  it('denies a different module before rendering queue metadata', () => {
    const f = TestBed.createComponent(ClubsComponent);
    f.componentRef.setInput('view', {
      ...AD09_FIXTURE,
      data: { ...AD09_FIXTURE.data, authorizedModules: ['social'] },
    });
    f.detectChanges();
    expect(f.nativeElement.querySelector('.h-screen')).toBeNull();
    expect(f.nativeElement.textContent).toContain('Administrative access denied');
  });
  it('does not retain author or evidence snippets in DOM attributes or summaries', () => {
    const f = TestBed.createComponent(ClubsComponent);
    const data = structuredClone(AD09_FIXTURE);
    const key = Object.keys(data.data!.fields)[0];
    (data.data!.fields as any)[key] = { value: 'PRIVATE-CANARY', restricted: true };
    f.componentRef.setInput('view', data);
    f.detectChanges();
    expect(f.nativeElement.outerHTML).not.toContain('PRIVATE-CANARY');
    expect(JSON.stringify(f.componentInstance.minimized())).not.toContain('PRIVATE-CANARY');
    expect(f.nativeElement.querySelectorAll('.restricted-evidence').length).toBeGreaterThan(0);
  });
});
