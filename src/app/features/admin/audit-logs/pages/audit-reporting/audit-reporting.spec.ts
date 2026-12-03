import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { describe, expect, it, vi } from 'vitest';
import { routes } from '../../../../../app.routes';
import {
  ADMIN_REVIEW_MINIMIZER,
  ADMIN_REVIEW_PROVIDER,
  ADMIN_REVIEW_REQUIREMENTS,
  AdminReviewBoundary,
} from '../../../../../core/api/adapters/admin-review-boundary';
import { SessionBoundary } from '../../../../../core/state/session/session-boundary';
import { CanonicalReviewComponent } from '../../../../../shared/components/canonical-review/canonical-review.component';
import { CanonicalReview } from '../../../../../shared/components/canonical-review/canonical-review.model';
import { projectSafeReviewStatus } from '../../../../../shared/components/operational-review-console/operational-review-state.component';
import { ReviewView } from '../../../../../shared/components/review-presentation/review-view';

const canary = 'R2D-TEST-PRIVATE-REPORT';
const expected = [
  ['AD70', 'security/audit-logs/compare/:id', 'AD70_Log_ContextDrawer', 'AD70_Export_DiffModal'],
  [
    'AD71',
    'security/audit-reports/export',
    'AD71_Report_PreviewDrawer',
    'AD71_Download_ReportModal',
  ],
  [
    'AD72',
    'security/audit-reports/schedules',
    'AD72_Schedule_EditorDrawer',
    'AD72_Delete_ScheduleModal',
  ],
  [
    'AD73',
    'security/audit-reports/executions/:id',
    'AD73_Full_LogDrawer',
    'AD73_Resend_EmailModal',
  ],
  [
    'AD74',
    'security/audit-reports/failures/:id',
    'AD74_Query_OptimizerDrawer',
    'AD74_Retry_ConfirmModal',
  ],
  [
    'AD75',
    'security/audit-reports/settings',
    'AD75_Recipient_AddDrawer',
    'AD75_Save_SettingsModal',
  ],
  [
    'AD76',
    'security/audit-reports/delivery-history',
    'AD76_Notification_PayloadDrawer',
    'AD76_Resend_ConfirmModal',
  ],
  [
    'AD83',
    'security/audit-reports/export-permissions',
    'AD83_Audit_DrilldownDrawer',
    'AD83_Export_AuditModal',
  ],
] as const;

function untrustedReport(screen: string): ReviewView {
  return {
    status: 'ready',
    data: {
      screen,
      resourceId: 'other-report',
      resourceModule: 'social',
      authorizedModules: ['social'],
      fields: { recipient: { module: 'social', value: canary, restricted: true } },
      rows: [{ id: canary, variant: 1, fields: {} }],
    },
  };
}

describe.each(expected)('%s audit & reporting', (id, path, drawer, modal) => {
  it('renders the guarded presentation and both source alternates without retaining private data', () => {
    const entry = routes.find((route) => route.path === path)!;
    const config = entry.data!['review'] as CanonicalReview;
    expect(config.id).toBe(id);
    expect(entry.canActivate).toHaveLength(2);
    expect(entry.data!['resource']).toBe(path.endsWith('/:id'));
    expect(config.overlays.map(({ source, layout }) => [source, layout])).toEqual([
      [drawer, 'drawer'],
      [modal, 'dialog'],
    ]);
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(CanonicalReviewComponent);
    fixture.componentRef.setInput('config', config);
    fixture.componentRef.setInput('view', untrustedReport(id));
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    expect(fixture.componentInstance.view()).toEqual({ status: 'unavailable' });
    expect(page.querySelector('h1')?.textContent).toBe(config.title);
    expect(page.outerHTML).not.toContain(canary);
    for (const alternate of config.overlays) {
      fixture.componentInstance.openOverlay(alternate);
      fixture.detectChanges();
      const dialog = page.querySelector('dialog:has([data-reference])')!;
      expect(dialog.querySelector('[data-reference]')?.getAttribute('data-reference')).toBe(
        alternate.source,
      );
      expect(dialog.querySelectorAll('button:not(:disabled)')).toHaveLength(2);
      if (alternate.action) {
        expect(dialog.querySelector('button:disabled')?.textContent?.trim()).toBe(alternate.action);
      }
      expect(dialog.outerHTML).not.toContain(canary);
      fixture.componentInstance.closeOverlay();
      fixture.detectChanges();
      expect(page.querySelector('dialog:has([data-reference])[open]')).toBeNull();
    }
    expect(fixture.componentInstance.rejectAction()).toBe(false);
  });

  it('denies unauthenticated access through the production route', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/' + path.replace(':id', 'opaque-report'));
    expect(harness.routeNativeElement?.querySelector('app-canonical-review')).toBeNull();
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain('Manage');
  });
});

it('retains AD27 and AD77–AD82, resolving approved cross-links to AD72 and AD76', () => {
  const existing = [
    ['AD77', 'delivery-failures/:id', ['schedules', 'delivery-history']],
    ['AD78', 'retry-rules', ['schedules']],
    ['AD79', 'retry-analytics', ['schedules']],
    ['AD80', 'retry-performance', ['delivery-history']],
    ['AD81', 'details/:id', ['delivery-history']],
    ['AD82', 'export-access', ['delivery-history']],
  ] as const;
  for (const [id, path, links] of existing) {
    const config = routes.find((route) => route.path === 'security/audit-reports/' + path)?.data?.[
      'review'
    ] as CanonicalReview;
    expect(config.id).toBe(id);
    for (const link of links) {
      const target = 'security/audit-reports/' + link;
      expect(config.links?.map(({ path }) => path)).toContain('/' + target);
      expect(routes.find((route) => route.path === target)?.canActivate).toHaveLength(2);
    }
  }
  expect(routes.find((route) => route.path === 'security/audit-logs')?.data?.['screen']).toBe(
    'AD27',
  );
  expect(routes.some((route) => route.data?.['screen'] === 'AD69')).toBe(false);
});

it('keeps report access deny-by-default even with a session and an available provider', async () => {
  const load = vi.fn(async () => untrustedReport('AD73'));
  TestBed.configureTestingModule({
    providers: [
      AdminReviewBoundary,
      { provide: ADMIN_REVIEW_PROVIDER, useValue: { available: true, load } },
      {
        provide: SessionBoundary,
        useValue: {
          state: signal({ status: 'authenticated' }),
          hasSession: () => true,
          allows: () => true,
        },
      },
    ],
  });
  const boundary = TestBed.inject(AdminReviewBoundary);
  for (const [screen] of expected) {
    await boundary.load({ screen });
    expect(boundary.state()).toEqual({ status: 'denied' });
  }
  expect(load).not.toHaveBeenCalled();
});

it('rejects mismatched report resources before caching and withholds a matching report payload', async () => {
  const load = vi.fn(async () => untrustedReport('AD73'));
  TestBed.configureTestingModule({
    providers: [
      AdminReviewBoundary,
      { provide: ADMIN_REVIEW_PROVIDER, useValue: { available: true, load } },
      {
        provide: ADMIN_REVIEW_REQUIREMENTS,
        useValue: { AD73: { permission: 'test.report.read', module: 'learning' } },
      },
      { provide: ADMIN_REVIEW_MINIMIZER, useValue: projectSafeReviewStatus },
      {
        provide: SessionBoundary,
        useValue: {
          state: signal({ status: 'authenticated' }),
          hasSession: () => true,
          allows: () => true,
        },
      },
    ],
  });
  const boundary = TestBed.inject(AdminReviewBoundary);
  await boundary.load({ screen: 'AD73', resourceId: 'opaque-report' });
  expect(boundary.state()).toEqual({ status: 'not-found' });
  await boundary.load({ screen: 'AD73', resourceId: 'other-report' });
  expect(boundary.state()).toEqual({ status: 'unavailable' });
});
