import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { PaginationComponent } from './pagination.component';

describe('Pagination controls', () => {
  it('displays the configured size and keeps the six-record option available on the Map queue', () => {
    const fixture = TestBed.createComponent(PaginationComponent);
    fixture.componentRef.setInput('size', 6);
    fixture.componentRef.setInput('pageSizes', [5, 6, 10, 25, 50]);
    fixture.detectChanges();
    const select: HTMLSelectElement = fixture.nativeElement.querySelector('select');
    const onSize = vi.fn();
    fixture.componentInstance.sizeChanged.subscribe(onSize);

    expect(select.value).toBe('6');
    select.value = '10';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    expect(onSize).toHaveBeenCalledExactlyOnceWith(10);

    fixture.componentRef.setInput('size', 10);
    fixture.detectChanges();
    expect(select.value).toBe('10');
    expect([...select.options].map((option) => option.value)).toContain('6');
    select.value = '';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    expect(onSize).toHaveBeenCalledOnce();
  });

  it('keeps previous and next buttons within the current record count', () => {
    const fixture = TestBed.createComponent(PaginationComponent);
    fixture.componentRef.setInput('total', 11);
    fixture.componentRef.setInput('size', 5);
    fixture.detectChanges();
    const previous: HTMLButtonElement = fixture.nativeElement.querySelector('[aria-label="Previous page"]');
    const next: HTMLButtonElement = fixture.nativeElement.querySelector('[aria-label="Next page"]');
    const status: HTMLElement = fixture.nativeElement.querySelector('[role="status"]');
    const onPage = vi.fn();
    fixture.componentInstance.pageChanged.subscribe(onPage);

    expect(previous.disabled).toBe(true);
    expect(status.textContent).toContain('Page 1 of 3');
    previous.click();
    expect(onPage).not.toHaveBeenCalled();
    next.click();
    expect(onPage).toHaveBeenLastCalledWith(2);

    fixture.componentRef.setInput('page', 3);
    fixture.detectChanges();
    expect(next.disabled).toBe(true);
    expect(status.textContent).toContain('Page 3 of 3');
    next.click();
    expect(onPage).toHaveBeenCalledOnce();
    previous.click();
    expect(onPage).toHaveBeenLastCalledWith(2);
  });
});
