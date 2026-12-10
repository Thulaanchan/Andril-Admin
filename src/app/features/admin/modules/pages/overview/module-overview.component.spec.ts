import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { ModuleOverviewComponent } from './module-overview.component';
import { AD07_FIXTURE } from '../../../../../../../tests/fixtures/ad07.fixture';
describe('AD07 canonical presentation without operational authority', () => {
  function setup(view: any = AD07_FIXTURE) {
    const f = TestBed.createComponent(ModuleOverviewComponent);
    f.componentRef.setInput('view', view);
    f.detectChanges();
    return f;
  }
  it('renders its canonical journey and reuses the approved shell', () => {
    const f = setup();
    expect(f.nativeElement.querySelector('h1').textContent).toBe('Module Management & Governance');
    expect(f.nativeElement.querySelectorAll('app-admin-shell')).toHaveLength(1);
  });
  it('keeps catalogue publication unavailable without an approved revision and Product reference', () => {
    const f = setup();
    const page: HTMLElement = f.nativeElement;
    const section = page.querySelector('[data-testid="module-overview-operator-actions"]')!;
    expect(section.textContent).toContain('Catalogue publication requires an approved revision');
    expect(section.querySelector('input, button')).toBeNull();
  });
  it.each(['unavailable', 'loading', 'empty', 'denied', 'error', 'not-found'])(
    'suppresses business data in %s state',
    (status) => {
      const f = setup({ ...AD07_FIXTURE, status });
      expect(f.nativeElement.querySelector('.h-screen')).toBeNull();
      expect(f.nativeElement.textContent).not.toContain('account@example.invalid');
      expect(f.nativeElement.querySelector('[role=status]')).toBeTruthy();
    },
  );
  it('never falls back to a different resource', () => {
    const f = setup();
    f.componentRef.setInput('resourceId', 'unknown-resource');
    f.detectChanges();
    expect(f.nativeElement.querySelector('.h-screen')).toBeNull();
    expect(f.nativeElement.textContent).toContain('Resource not found');
  });
  it('denies administrative confirmation and clears its context on invalidation', () => {
    const f = setup();
    f.componentInstance.openReview('Review', 'resource-one');
    f.detectChanges();
    const confirm = [...f.nativeElement.querySelectorAll('button')].find(
      (b: any) => b.textContent === 'Confirm unavailable',
    ) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    f.componentRef.setInput('view', { status: 'denied' });
    f.detectChanges();
    expect(f.componentInstance.reviewOpen()).toBe(false);
    expect(f.componentInstance.reviewResource()).toBe('');
  });
  it('keeps the chart and decorative placeholders visible with no authorized fields', () => {
    const f = setup({ ...AD07_FIXTURE, data: { ...AD07_FIXTURE.data!, fields: {} } });
    const root = f.nativeElement as HTMLElement;
    expect(root.querySelectorAll('.bar-track')).toHaveLength(3);
    expect(root.querySelectorAll('.bar-fill')).toHaveLength(0);
    const icons = [...root.querySelectorAll('.kpi-icon-box span, .mod-avatar span')];
    expect(icons.map((icon) => icon.textContent)).toEqual(Array(7).fill('—'));
  });

  it('uses authorized percentages and preserves an explicit zero', () => {
    const value = 'LongModuleIconLabel'.repeat(8);
    const f = setup({
      ...AD07_FIXTURE,
      data: {
        ...AD07_FIXTURE.data!,
        fields: {
          f8: { value: '' },
          f20: { value, module: 'learning' },
          f62: { value: '10 MAU (25%)', module: 'learning' },
          f64: { value: '0', module: 'hobbies' },
          f66: { value: 'Unavailable', module: 'social' },
        },
      },
    });
    const root = f.nativeElement as HTMLElement;
    const bars = [...root.querySelectorAll<HTMLElement>('.bar-row')];
    expect(bars[0].querySelector<HTMLElement>('.bar-fill')?.style.width).toBe('25%');
    expect(bars[1].querySelector<HTMLElement>('.bar-fill')?.style.width).toBe('0%');
    expect(bars[1].querySelector('.bar-meta')?.textContent).toContain('0');
    expect(bars[2].querySelector('.bar-fill')).toBeNull();
    expect(root.querySelector('.module-big-card .mod-avatar span')?.textContent).toBe(value);
    expect(root.querySelector('.kpi-icon-box span')?.textContent).toBe('—');
  });
});
