import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { describe, it, expect, vi } from 'vitest';
import { FlagQueueComponent } from './flag-queue.component';
import { AD15_FIXTURE } from '../../../../../../../tests/fixtures/ad15.fixture';
describe('AD15 telemetry and safe case navigation', () => {
  function setup() {
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const f = TestBed.createComponent(FlagQueueComponent);
    f.componentRef.setInput('view', AD15_FIXTURE);
    f.detectChanges();
    return f;
  }
  it('renders four summary cards, fourteen stacked chart segments and three health gauges', () => {
    const f = setup();
    expect(f.nativeElement.querySelectorAll('.kpi-card')).toHaveLength(4);
    const governance = f.nativeElement.querySelector('.governance-banner').textContent;
    expect(governance).toContain('Human-In-The-Loop Governance');
    expect(governance).toContain(
      'Automated suspensions or algorithmic penalties are strictly prohibited',
    );
    expect(f.nativeElement.querySelectorAll('.bar-scam,.bar-harass')).toHaveLength(14);
    expect(f.nativeElement.querySelectorAll('.gauge-bar-fill')).toHaveLength(3);
  });
  it('filters known modules and searches only the minimized incident projection', () => {
    const f = setup();
    f.componentInstance.setModule('learning');
    expect(f.componentInstance.filteredRows()).toHaveLength(1);
    f.componentInstance.setQuery('I-FIX01-PRIVATE');
    expect(f.componentInstance.filteredRows()).toEqual([]);
  });
  it('never invents missing chart metrics', () => {
    const f = setup();
    expect(f.componentInstance.metric('missing')).toBeNull();
    f.componentRef.setInput('view', {
      ...AD15_FIXTURE,
      data: { ...AD15_FIXTURE.data!, fields: { geometry14: { value: '0' } } },
    });
    f.detectChanges();
    expect(f.componentInstance.metric('geometry14')).toBe(0);
    expect(f.componentInstance.metric('geometry15')).toBeNull();
    const gauges = [...f.nativeElement.querySelectorAll('.gauge-bar-fill')] as HTMLElement[];
    expect(gauges.map((gauge) => gauge.style.width)).toEqual(['0%', '0%', '0%']);
    f.componentRef.setInput('view', { status: 'unavailable' });
    f.detectChanges();
    expect(f.nativeElement.querySelector('.bar-scam')).toBeNull();
  });
  it('previews the selected row and navigates only when its review button is clicked', () => {
    const f = setup();
    const spy = vi.fn();
    f.componentInstance.navigationRequested.subscribe(spy);
    const page: HTMLElement = f.nativeElement;
    const [preview, review] = page.querySelectorAll<HTMLButtonElement>('tbody tr .table-action-btn');
    preview.click();
    f.detectChanges();
    const dialog = page.querySelector<HTMLDialogElement>('dialog[open]')!;
    expect(dialog.textContent).toContain('TEST-AI-001');
    expect(spy).not.toHaveBeenCalled();
    dialog.querySelector<HTMLButtonElement>('[aria-label="Close dialog"]')!.click();
    f.detectChanges();
    expect(dialog.open).toBe(false);
    review.click();
    expect(spy).toHaveBeenCalledWith({ path: '/ai-safety', resourceId: 'TEST-AI-001' });
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledExactlyOnceWith([
      '/ai-safety',
      'TEST-AI-001',
    ]);
  });
  it('withholds global aggregates and unscoped records under partial module authority', () => {
    const f = setup();
    f.componentRef.setInput('view', {
      ...AD15_FIXTURE,
      data: {
        ...AD15_FIXTURE.data!,
        authorizedModules: ['learning'],
        rows: [
          ...AD15_FIXTURE.data!.rows,
          { ...AD15_FIXTURE.data!.rows[0], id: 'unscoped', module: undefined },
        ],
      },
    });
    f.detectChanges();
    expect(f.componentInstance.view().data?.fields).toEqual({});
    expect(f.componentInstance.view().data?.rows).toHaveLength(1);
    expect(f.componentInstance.view().data?.rows[0].module).toBe('learning');
    expect(f.componentInstance.metric('geometry0')).toBeNull();
  });

  it('renders an API-shaped Social flag using only its authorized queue metadata', () => {
    const f = setup();
    const id = '11111111-1111-4111-8111-111111111111';
    f.componentRef.setInput('view', {
      status: 'ready',
      data: {
        screen: 'AD15', fields: {}, authorizedModules: ['social'],
        rows: [{ id, variant: 0, module: 'social', fields: {
          f59: { value: id, module: 'social' },
          status: { value: 'PendingHumanReview', module: 'social' },
          contentDigest: { value: 'private-digest' },
        } }],
      },
    });
    f.detectChanges();
    const page: HTMLElement = f.nativeElement;
    const moduleSelect = page.querySelector<HTMLSelectElement>('select.filter-select:not([disabled])')!;
    moduleSelect.value = 'social';
    moduleSelect.dispatchEvent(new Event('change'));
    f.detectChanges();
    const row = page.querySelector('tbody tr')!;
    expect(row.textContent).toContain(id);
    expect(row.textContent).toContain('Pending human review');
    expect(row.textContent).toContain('Social (18+)');
    expect(page.textContent).not.toContain('private-digest');
    expect(moduleSelect.textContent).not.toContain('Hobbies');
    const review = [...row.querySelectorAll('button')].find((button) => button.textContent?.trim() === 'Review Flag');
    review!.click();
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledExactlyOnceWith(['/ai-safety', id]);
  });
});
