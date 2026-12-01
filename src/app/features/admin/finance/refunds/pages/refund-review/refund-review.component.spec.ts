import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { RefundReviewComponent } from './refund-review.component';
import { AD29_FIXTURE } from '../../../../../../../../tests/fixtures/ad29.fixture';
describe('AD29 safe economy presentation', () => {
  function setup(view: any = AD29_FIXTURE) {
    const f = TestBed.createComponent(RefundReviewComponent);
    f.componentRef.setInput('view', view);
    f.detectChanges();
    return f;
  }
  it('retains the canonical title, one shell and required summary-card structure', () => {
    const f = setup();
    expect(f.nativeElement.querySelector('h1').textContent).toBe('Refund & Dispute Management');
    expect(f.nativeElement.querySelectorAll('app-admin-shell')).toHaveLength(1);
    expect(f.nativeElement.querySelectorAll('.metric-card')).toHaveLength(4);
  });
  it.each(['loading', 'empty', 'unavailable', 'denied', 'error', 'not-found'])(
    'drops private payloads before input/cache in %s state',
    (status) => {
      const f = setup({ status, data: { ...AD29_FIXTURE.data, private: 'J-FIX-PRIVATE-DENIED' } });
      expect(f.componentInstance.view().data).toBeUndefined();
      expect(JSON.stringify(f.componentInstance.minimized())).not.toContain('J-FIX-PRIVATE');
      expect(f.nativeElement.outerHTML).not.toContain('J-FIX-PRIVATE');
      expect(f.nativeElement.querySelector('.h-screen')).toBeNull();
    },
  );
  it('never substitutes a record for an unknown requested ID', () => {
    const f = setup();
    f.componentRef.setInput('resourceId', 'unknown-account-transaction');
    f.detectChanges();
    expect(f.nativeElement.querySelector('.h-screen')).toBeNull();
    expect(f.nativeElement.textContent).toContain('Resource not found');
    expect(f.componentInstance.filteredRows()).toEqual([]);
  });
  it('does not accept a response for another screen', () => {
    const f = setup({ ...AD29_FIXTURE, data: { ...AD29_FIXTURE.data, screen: 'AD99' } });
    expect(f.componentInstance.view()).toEqual({ status: 'not-found' });
  });
  it.each(['accountCredentials', 'providerSecret', 'auditNotes', 'entitlements'])(
    'minimizes unmarked %s before state, tooltips and hidden DOM',
    (key) => {
      const raw: any = structuredClone(AD29_FIXTURE);
      raw[key] = 'J-FIX-PRIVATE-ROOT';
      raw.data[key] = 'J-FIX-PRIVATE-DOSSIER';
      raw.data.fields = {
        f13: { value: 'J-FIX-PRIVATE-PRICE' },
        f15: { value: 'J-FIX-PRIVATE-TELEMETRY' },
        private: {
          value: 'J-FIX-PRIVATE-TOOLTIP',
          title: 'J-FIX-PRIVATE-"Refund & Dispute Management"',
        },
      };
      for (const row of raw.data.rows) {
        row[key] = 'J-FIX-PRIVATE-ROW';
        for (const field of Object.values(row.fields) as any[])
          field.value = 'J-FIX-PRIVATE-UNMARKED';
      }
      const f = setup(raw);
      expect(JSON.stringify(f.componentInstance.view())).not.toContain('J-FIX-PRIVATE');
      expect(JSON.stringify(f.componentInstance.minimized())).not.toContain('J-FIX-PRIVATE');
      expect(f.nativeElement.outerHTML).not.toContain('J-FIX-PRIVATE');
    },
  );
  it.each([null, { rows: null }, { rows: [{ id: '' }] }, { resourceId: '<invalid>' }])(
    'fails safely on a malformed record without exposing another account',
    (patch) => {
      const f = setup({
        status: 'ready',
        data: patch === null ? null : { ...AD29_FIXTURE.data, ...patch },
      });
      expect(f.componentInstance.view().data).toBeUndefined();
      expect(f.nativeElement.querySelector('.h-screen')).toBeNull();
    },
  );
  it('searches only minimized opaque metadata', () => {
    const f = setup();
    const id = f.componentInstance.visibleRows()[0].id;
    f.componentInstance.setQuery(id);
    expect(f.componentInstance.filteredRows()).toHaveLength(1);
    f.componentInstance.setQuery('PRIVATE-PAYMENT');
    expect(f.componentInstance.filteredRows()).toEqual([]);
  });
  it('keeps repeated confirmations read-only and rejects record substitution', () => {
    const f = setup();
    const before = JSON.stringify(f.componentInstance.view());
    f.componentInstance.openReview('Review', 'foreign-transaction');
    expect(f.componentInstance.reviewOpen()).toBe(false);
    const id = f.componentInstance.visibleRows()[0].id;
    f.componentInstance.openReview('Review', id);
    f.componentInstance.openReview('Review', id);
    f.detectChanges();
    expect(
      [...f.nativeElement.querySelectorAll('button')].find(
        (b: any) => b.textContent === 'Confirm unavailable',
      ).disabled,
    ).toBe(true);
    expect(JSON.stringify(f.componentInstance.view())).toBe(before);
    f.componentRef.setInput('view', { status: 'denied' });
    f.detectChanges();
    expect(f.componentInstance.reviewOpen()).toBe(false);
    expect(f.componentInstance.reviewResource()).toBe('');
    expect(f.componentInstance.view().data).toBeUndefined();
  });
  it('clears stale review context when the selected record leaves the visible authorized projection', () => {
    const f = setup();
    f.componentInstance.openReview('Review', f.componentInstance.visibleRows()[0].id);
    f.detectChanges();
    f.componentInstance.setQuery('no-matching-record');
    f.detectChanges();
    expect(f.componentInstance.reviewOpen()).toBe(false);
    expect(f.componentInstance.reviewResource()).toBe('');
  });
});
