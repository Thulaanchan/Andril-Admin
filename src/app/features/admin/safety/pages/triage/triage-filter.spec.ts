import { Router } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { describe, it, expect, vi } from 'vitest';
import { TriageComponent } from './triage.component';
import { AD12_FIXTURE } from '../../../../../../../tests/fixtures/ad12.fixture';
describe('Central triage local queries and guarded navigation intent', () => {
  function setup() {
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const f = TestBed.createComponent(TriageComponent);
    f.componentRef.setInput('view', AD12_FIXTURE);
    f.detectChanges();
    return f;
  }
  it('filters Learning cases without correlating other module personas', () => {
    const f = setup();
    f.componentInstance.selectedTab.set('Learning');
    expect(f.componentInstance.filteredRows()).toHaveLength(2);
    expect(f.componentInstance.filteredRows().every((r) => r.module === 'learning')).toBe(true);
  });
  it('only emits navigation for a visible case and an approved frontend destination', () => {
    const f = setup();
    const spy = vi.fn();
    f.componentInstance.navigationRequested.subscribe(spy);
    const row = f.componentInstance.visibleRows()[0];
    f.componentInstance.navigateTo('/groups/zones', row.id);
    expect(spy).toHaveBeenCalledWith({ path: '/groups/zones', resourceId: row.id });
    f.componentInstance.navigateTo('/groups/zones', 'unknown-case');
    f.componentInstance.navigateTo('https://external.invalid', row.id);
    expect(spy).toHaveBeenCalledTimes(1);
  });
  it('searches the minimized local projection and exposes a genuine empty state', () => {
    const f = setup();
    f.componentInstance.setQuery('PRIVATE-CONTEXT');
    f.detectChanges();
    expect(f.componentInstance.filteredRows()).toEqual([]);
    expect(f.nativeElement.textContent).toContain('No matching records');
  });
  it('normalizes the Social 18+ tab label without joining identities', () => {
    const f = setup();
    f.componentInstance.selectedTab.set('Social (18+)');
    expect(f.componentInstance.filteredRows()).toHaveLength(3);
  });
  it('routes the actual module action binding with its selected case', () => {
    const f = setup();
    const spy = vi.fn();
    f.componentInstance.navigationRequested.subscribe(spy);
    (f.nativeElement.querySelector('tbody button') as HTMLButtonElement).click();
    expect(spy).toHaveBeenCalledWith({
      path: '/groups/zones',
      resourceId: f.componentInstance.visibleRows()[0].id,
    });
    expect(f.componentInstance.reviewOpen()).toBe(false);
  });
});
