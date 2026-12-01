import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { ZonesComponent } from './zones.component';
import { AD11_FIXTURE } from '../../../../../../../tests/fixtures/ad11.fixture';
describe('AD11 resource and module isolation', () => {
  it('denies a different module before rendering queue metadata', () => {
    const f = TestBed.createComponent(ZonesComponent);
    f.componentRef.setInput('view', {
      ...AD11_FIXTURE,
      data: { ...AD11_FIXTURE.data, authorizedModules: ['learning'] },
    });
    f.detectChanges();
    expect(f.nativeElement.querySelector('.h-screen')).toBeNull();
    expect(f.nativeElement.textContent).toContain('Administrative access denied');
  });
  it('does not retain author or evidence snippets in DOM attributes or summaries', () => {
    const f = TestBed.createComponent(ZonesComponent);
    const data = structuredClone(AD11_FIXTURE);
    const key = Object.keys(data.data!.fields)[0];
    (data.data!.fields as any)[key] = { value: 'PRIVATE-CANARY', restricted: true };
    f.componentRef.setInput('view', data);
    f.detectChanges();
    expect(f.nativeElement.outerHTML).not.toContain('PRIVATE-CANARY');
    expect(JSON.stringify(f.componentInstance.minimized())).not.toContain('PRIVATE-CANARY');
    expect(f.nativeElement.querySelectorAll('.restricted-evidence').length).toBeGreaterThan(0);
  });
});
