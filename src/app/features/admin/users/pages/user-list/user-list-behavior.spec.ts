import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { UserListComponent } from './user-list.component';
import { AD04_FIXTURE } from '../../../../../../../tests/fixtures/ad04.fixture';
describe('Directory query, filter and pagination behavior', () => {
  function setup() {
    const f = TestBed.createComponent(UserListComponent);
    f.componentRef.setInput('view', AD04_FIXTURE);
    f.detectChanges();
    return f;
  }
  it('searches supplied registration records, and clears to the original set', () => {
    const f = setup();
    f.componentInstance.setQuery('not-a-registration');
    f.detectChanges();
    expect(f.componentInstance.visibleRows()).toEqual([]);
    expect(f.nativeElement.textContent).toContain('No matching records');
    f.componentInstance.resetFilters();
    expect(f.componentInstance.filteredRows()).toHaveLength(5);
  });
  it('filters only the chosen option and resets pagination', () => {
    const f = setup();
    f.componentInstance.page.set(2);
    f.componentInstance.setFilter('1', '2');
    expect(f.componentInstance.page()).toBe(1);
    expect(f.componentInstance.filteredRows().every((r) => r.filters?.['1']?.includes('2'))).toBe(
      true,
    );
  });
  it('paginates without inventing additional server records', () => {
    const f = setup();
    f.componentInstance.pageSize.set(2);
    expect(f.componentInstance.visibleRows()).toHaveLength(2);
    const first = f.componentInstance.visibleRows()[0].id;
    f.componentInstance.page.set(2);
    expect(f.componentInstance.visibleRows()[0].id).not.toBe(first);
    f.componentInstance.page.set(3);
    expect(f.componentInstance.visibleRows()).toHaveLength(1);
  });
  it('applies and resets search and status using the rendered controls', () => {
    const f = setup();
    const input: HTMLInputElement = f.nativeElement.querySelector('.filter-search-input');
    const status: HTMLSelectElement = f.nativeElement.querySelector('[aria-label="All Statuses"]');
    const reset: HTMLButtonElement = f.nativeElement.querySelector('.filter-btn-reset');
    const component = f.componentInstance;

    status.value = '2';
    status.dispatchEvent(new Event('change', { bubbles: true }));
    f.detectChanges();
    const matching = component.visibleRows();
    expect(matching.length).toBeGreaterThan(0);
    expect(matching.length).toBeLessThan(5);
    expect(matching.every((row) => row.filters?.['1']?.includes('2'))).toBe(true);

    input.value = 'not-a-registration';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('No matching records');
    reset.click();
    f.detectChanges();
    expect(input.value).toBe('');
    expect(status.value).toBe('');
    expect(component.visibleRows()).toHaveLength(5);
  });
});
