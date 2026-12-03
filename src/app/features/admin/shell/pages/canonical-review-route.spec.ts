import { TestBed } from '@angular/core/testing';
import { convertToParamMap, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { describe, expect, it } from 'vitest';
import { routes } from '../../../../app.routes';
import { CanonicalReviewComponent } from '../../../../shared/components/canonical-review/canonical-review.component';
import { CanonicalReview } from '../../../../shared/components/canonical-review/canonical-review.model';
import { reviewSegmentTab } from './canonical-review-route.component';
import { reviewResourceId } from './review-resource-id';

const r2bRoutes = routes.filter(
  (entry) =>
    entry.data?.['review'] && !/^AD(?:6[2-8]|7[0-6]|8[3-9]|9[0-2])$/.test(entry.data['review'].id),
);
const presentations = r2bRoutes.flatMap((route) => {
  const review = route.data?.['review'] as CanonicalReview | undefined;
  const tabs = route.data?.['segmentTabs'] as Record<string, CanonicalReview> | undefined;
  return review ? [review, ...Object.values(tabs ?? {})] : [];
});

describe('canonical review navigation', () => {
  it('validates bounded opaque IDs and handles duplicate or invalid segment tabs', () => {
    expect(reviewResourceId('notice-123_OK')).toBe('notice-123_OK');
    for (const invalid of [null, '', 'x/y', 'x.y', 'x y', '<x>', 'a'.repeat(97)]) {
      expect(reviewResourceId(invalid)).toBeNull();
    }
    expect(reviewSegmentTab(convertToParamMap({ tab: 'usage' }))).toBe('usage');
    expect(reviewSegmentTab(convertToParamMap({ tab: 'history' }))).toBe('history');
    expect(reviewSegmentTab(convertToParamMap({ tab: ['usage', 'history'] }))).toBe('overview');
    expect(reviewSegmentTab(convertToParamMap({ tab: 'other' }))).toBe('overview');
  });

  it('places static Notifications routes ahead of the notice resource route', () => {
    const paths = routes.map((entry) => entry.path);
    expect(paths.indexOf('notifications/delivery-logs')).toBeLessThan(
      paths.indexOf('notifications/:id'),
    );
    expect(paths.indexOf('notifications/failures/:id')).toBeLessThan(
      paths.indexOf('notifications/:id'),
    );
  });

  it.each([
    '/notifications/sample-id',
    '/notifications/delivery-logs',
    '/notifications/failures/sample-id',
  ])('denies unauthenticated direct navigation to %s', async (url) => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    expect(harness.routeNativeElement?.querySelector('app-canonical-review')).toBeNull();
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain('Manage');
  });
});

describe.each(presentations)('$id canonical presentation', (review) => {
  it('renders both alternate states with inert controls and unavailable metrics', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(CanonicalReviewComponent);
    fixture.componentRef.setInput('config', review);
    fixture.componentRef.setInput('view', {
      status: 'ready',
      data: { screen: review.id, title: 'R2B-TEST-PRIVATE-ROW' },
    });
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('h1')?.textContent).toBe(review.title);
    expect(root.textContent).toContain('Unavailable');
    expect(root.textContent).not.toContain('R2B-TEST-PRIVATE-ROW');
    for (const alternate of review.overlays) {
      fixture.componentInstance.openOverlay(alternate);
      fixture.detectChanges();
      expect(root.querySelector('dialog:has([data-reference]) h2')?.textContent).toBe(
        alternate.title,
      );
      expect(root.querySelector('[data-reference]')?.getAttribute('data-reference')).toBe(
        alternate.source,
      );
      if (alternate.action) {
        expect(
          root.querySelector('dialog:has([data-reference]) button:disabled')?.textContent?.trim(),
        ).toBe(alternate.action);
      }
      expect(fixture.componentInstance.rejectAction()).toBe(false);
      fixture.componentInstance.closeOverlay();
      fixture.detectChanges();
      expect(!!root.querySelector('dialog:has([data-reference])[open]')).toBe(false);
    }
  });
});

it('resolves the retained segment tabs within their resource route', async () => {
  const segment = routes.find((entry) => entry.path === 'notifications/audience/segments/:id')!;
  TestBed.configureTestingModule({ providers: [provideRouter([{ ...segment, canActivate: [] }])] });
  const harness = await RouterTestingHarness.create();
  for (const [query, expected] of [
    ['', 'AD58'],
    ['?tab=usage', 'AD59'],
    ['?tab=history', 'AD60'],
    ['?tab=unknown', 'AD58'],
    ['?tab=usage&tab=history', 'AD58'],
  ]) {
    await harness.navigateByUrl('/notifications/audience/segments/opaque-id' + query);
    expect(
      harness.routeNativeElement?.querySelector('[data-screen]')?.getAttribute('data-screen'),
    ).toBe(expected);
    expect(
      harness.routeNativeElement?.querySelectorAll('.review-tabs [aria-current="page"]'),
    ).toHaveLength(1);
  }
  await harness.navigateByUrl('/notifications/audience/segments/%3Cinvalid%3E?tab=usage');
  expect(harness.routeNativeElement?.textContent).toContain(
    'The requested resource could not be matched to this screen.',
  );
}, 15000);

it('registers exactly the 18 R2-B routes and excludes merged IDs', () => {
  const batch = r2bRoutes;
  expect(batch).toHaveLength(18);
  expect(presentations).toHaveLength(20);
  expect(new Set(presentations.map((entry) => entry.id)).size).toBe(20);
  expect(presentations.some((entry) => ['AD44', 'AD50', 'AD53', 'AD57'].includes(entry.id))).toBe(
    false,
  );
  expect(batch.every((entry) => entry.canActivate?.length === 2)).toBe(true);
});
