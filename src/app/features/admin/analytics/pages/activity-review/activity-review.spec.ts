import { minimizeReview } from '../../../../../shared/components/review-presentation/review-view';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { describe, expect, it } from 'vitest';
import { routes } from '../../../../../app.routes';
import { CanonicalReviewComponent } from '../../../../../shared/components/canonical-review/canonical-review.component';
import { CanonicalReview } from '../../../../../shared/components/canonical-review/canonical-review.model';

const expected = [
  ['AD62', 'analytics/audience-insights'],
  ['AD63', 'analytics/engagement'],
  ['AD64', 'analytics/retention'],
  ['AD65', 'analytics/user-activity'],
  ['AD66', 'analytics/user-timeline'],
  ['AD67', 'analytics/events/:id'],
  ['AD68', 'security/escalations/:id'],
] as const;
const presentations = expected.map(([id, path]) => ({
  id,
  path,
  entry: routes.find((route) => route.path === path)!,
}));

describe.each(presentations)('$id', ({ id, path, entry }) => {
  it('renders both canonical alternate states without accepting private or aggregate data from an unverified source', () => {
    const config = entry.data!['review'] as CanonicalReview;
    expect(config.id).toBe(id);
    expect(entry.canActivate).toHaveLength(2);
    expect(entry.loadComponent).toBeDefined();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(CanonicalReviewComponent);
    fixture.componentRef.setInput('config', config);
    fixture.componentRef.setInput('view', {
      status: 'ready',
      data: {
        screen: id,
        resourceId: 'different-resource',
        resourceModule: 'social',
        authorizedModules: ['social'],
        fields: {
          zero: { value: '0' },
          evidence: { value: 'R2C-TEST-PRIVATE-EVIDENCE', restricted: true },
        },
        rows: [],
      },
    });
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('h1')?.textContent).toBe(config.title);
    expect(root.outerHTML).not.toContain('R2C-TEST-PRIVATE-EVIDENCE');
    expect(
      [...root.querySelectorAll('.metrics dd')].every(
        (element) => element.textContent?.trim() === 'Unavailable',
      ),
    ).toBe(true);
    expect(fixture.componentInstance.view()).toEqual({ status: 'unavailable' });
    for (const variant of config.overlays) {
      fixture.componentInstance.openOverlay(variant);
      fixture.detectChanges();
      const dialog = root.querySelector('dialog:has([data-reference])')!;
      expect(dialog.querySelector('h2')?.textContent).toBe(variant.title);
      expect(dialog.querySelector('[data-reference]')?.getAttribute('data-reference')).toBe(
        variant.source,
      );
      expect(dialog.querySelectorAll('button:not(:disabled)')).toHaveLength(2);
      if (variant.action)
        expect(dialog.querySelector('button:disabled')?.textContent?.trim()).toBe(variant.action);
      fixture.componentInstance.closeOverlay();
      fixture.detectChanges();
      expect(root.querySelector('dialog:has([data-reference])[open]')).toBeNull();
    }
    expect(fixture.componentInstance.rejectAction()).toBe(false);
    if (id === 'AD68') {
      expect(root.querySelector('fieldset[disabled]')).not.toBeNull();
      expect(root.textContent).toContain('Major sanctions require authorized human review');
    }
  });

  it('blocks direct unauthenticated navigation', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/' + path.replace(':id', 'opaque-case'));
    expect(harness.routeNativeElement?.querySelector('app-canonical-review')).toBeNull();
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain('Manage');
  });
});

it('keeps static paths ahead of the event route and retains AD69 in AD27', () => {
  const event = routes.findIndex((entry) => entry.path === 'analytics/events/:id');
  for (const [, path] of expected.slice(0, 5)) {
    const index = routes.findIndex((entry) => entry.path === path);
    expect(index).toBeGreaterThan(-1);
    expect(index).toBeLessThan(event);
  }
  expect(routes.some((entry) => entry.data?.['screen'] === 'AD69')).toBe(false);
  expect(routes.find((entry) => entry.path === 'security/audit-logs')?.data?.['screen']).toBe(
    'AD27',
  );
});

it('preserves an explicit zero while excluding missing and out-of-scope values at the shared boundary', () => {
  const source = {
    status: 'ready' as const,
    data: {
      screen: 'AD64',
      authorizedModules: ['learning', 'social'] as const,
      rows: [],
      fields: {
        observed: { value: '0', module: 'learning' as const },
        otherModule: { value: 'R2C-TEST-PRIVATE-CROSS-MODULE', module: 'social' as const },
        evidence: { value: 'R2C-TEST-PRIVATE-EVIDENCE', restricted: true },
      },
    },
  };
  const result = minimizeReview(source, ['learning']);
  expect(result.data?.fields).toEqual({ observed: { value: '0', module: 'learning' } });
  expect(result.data?.fields['unobserved']).toBeUndefined();
});
