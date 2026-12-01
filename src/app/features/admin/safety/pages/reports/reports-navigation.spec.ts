import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { describe, it, expect, vi } from 'vitest';
import { ReportsComponent } from './reports.component';
import { AD13_FIXTURE } from '../../../../../../../tests/fixtures/ad13.fixture';
describe('Report registry investigation binding', () => {
  it('previews the selected case and emits guarded full-investigation intent', () => {
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const f = TestBed.createComponent(ReportsComponent);
    f.componentRef.setInput('view', AD13_FIXTURE);
    f.detectChanges();
    const buttons = [
      ...f.nativeElement.querySelectorAll('tbody tr:first-child button'),
    ] as HTMLButtonElement[];
    buttons.find((b) => b.textContent?.includes('Preview'))!.click();
    expect(f.componentInstance.reviewOpen()).toBe(true);
    expect(f.componentInstance.reviewLayout()).toBe('drawer');
    f.componentInstance.reviewOpen.set(false);
    const spy = vi.fn();
    f.componentInstance.navigationRequested.subscribe(spy);
    buttons.find((b) => b.textContent?.includes('Investigate'))!.click();
    expect(spy).toHaveBeenCalledWith({
      path: '/reports',
      resourceId: f.componentInstance.visibleRows()[0].id,
    });
  });
});
