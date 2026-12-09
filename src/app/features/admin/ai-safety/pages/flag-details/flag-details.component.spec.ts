import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { FlagDetailsComponent } from './flag-details.component';
import { AD16_FIXTURE } from '../../../../../../../tests/fixtures/ad16.fixture';
describe('AD16 canonical safe presentation', () => {
  function setup(view: any = AD16_FIXTURE) {
    const f = TestBed.createComponent(FlagDetailsComponent);
    f.componentRef.setInput('view', view);
    f.detectChanges();
    return f;
  }
  it('renders the human flag review heading and exactly one approved shell', () => {
    const f = setup();
    expect(f.nativeElement.querySelector('h1').textContent).toBe('AI Safety Flag Review');
    expect(f.nativeElement.querySelectorAll('app-admin-shell')).toHaveLength(1);
  });
  it.each(['loading', 'empty', 'unavailable', 'denied', 'error', 'not-found'])(
    'drops every private input field before storing %s state',
    (status) => {
      const f = setup({
        status,
        data: {
          ...AD16_FIXTURE.data,
          notes: 'I-FIX01-PRIVATE-NOTES',
          fields: { private: { value: 'I-FIX01-PRIVATE-EXCERPT' } },
        },
      });
      expect(f.nativeElement.querySelector('.h-screen')).toBeNull();
      expect(JSON.stringify(f.componentInstance.view())).not.toContain('I-FIX01-PRIVATE');
      expect(f.nativeElement.outerHTML).not.toContain('I-FIX01-PRIVATE');
    },
  );
  it('does not fall back on an unknown resource', () => {
    const f = setup();
    f.componentRef.setInput('resourceId', 'unknown-case');
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('Flag not found');
    expect(f.nativeElement.querySelector('.h-screen')).toBeNull();
  });
  it('rejects a snapshot for a different screen', () => {
    const f = setup({ ...AD16_FIXTURE, data: { ...AD16_FIXTURE.data, screen: 'unknown-screen' } });
    expect(f.nativeElement.querySelector('.h-screen')).toBeNull();
    expect(f.componentInstance.view().data).toBeUndefined();
  });
  it('does not show decision controls without a verified current flag revision', () => {
    const f = setup();
    expect(f.componentInstance.canDecide()).toBe(false);
    expect(f.nativeElement.querySelector('.ai-decision-options')).toBeNull();
    expect(f.componentInstance.confirmationOpen()).toBe(false);
    const confirm = [...f.nativeElement.querySelectorAll('button')].find(
      (b: any) => b.textContent.includes('Confirm human decision'),
    ) as HTMLButtonElement;
    expect(confirm?.disabled).toBe(true);
  });
});
