import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { IncidentQueueComponent } from './incident-queue.component';
import { AD17_FIXTURE } from '../../../../../../../tests/fixtures/ad17.fixture';
describe('AD17 communication responsibilities and local filters', () => {
  function setup() {
    const f = TestBed.createComponent(IncidentQueueComponent);
    f.componentRef.setInput('view', AD17_FIXTURE);
    f.detectChanges();
    return f;
  }
  it.each([
    ['chat', 3],
    ['live-stream', 1],
    ['call', 1],
  ] as const)('keeps %s incidents distinct from other communication kinds', (kind, count) => {
    const f = setup();
    f.componentInstance.selectChannel(kind);
    expect(f.componentInstance.filteredRows()).toHaveLength(count);
    expect(f.componentInstance.filteredRows().every((r) => r.channelKind === kind)).toBe(true);
  });
  it('does not infer chat identity or media authority from the module grant', () => {
    const f = setup();
    f.componentRef.setInput('view', {
      ...AD17_FIXTURE,
      data: { ...AD17_FIXTURE.data, authorizedModules: ['learning'] },
    });
    f.detectChanges();
    expect(f.componentInstance.view().data?.fields).toEqual({});
    expect(f.componentInstance.filteredRows()).toHaveLength(1);
    expect(f.componentInstance.filteredRows()[0].module).toBe('learning');
    expect(f.nativeElement.querySelectorAll('audio,video,iframe')).toHaveLength(0);
  });
  it('searches only safe incident metadata and does not mutate any incident on review', () => {
    const f = setup();
    const before = JSON.stringify(f.componentInstance.view());
    f.componentInstance.setQuery('PRIVATE-TRANSCRIPT');
    expect(f.componentInstance.filteredRows()).toEqual([]);
    f.componentInstance.resetFilters();
    f.componentInstance.openReview('Resolve', 'TEST-INCIDENT-001');
    expect(JSON.stringify(f.componentInstance.view())).toBe(before);
  });
});
