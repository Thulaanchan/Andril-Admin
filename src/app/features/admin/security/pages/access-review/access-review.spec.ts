import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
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

const privateCanary = 'R2E-TEST-PRIVATE-PERMISSION';
const expected = [
  {
    id: 'AD84',
    title: 'Dual-Control Permission Change Review & Authorization',
    path: 'settings/roles/permission-requests',
    alternates: ['AD84_Review_NotesDrawer', 'AD84_Approve_ConfirmModal'],
  },
  {
    id: 'AD85',
    title: 'Privileged Role Permission Change Audit Trail',
    path: 'settings/roles/audit-trail',
    alternates: ['AD85_Change_DiffDrawer', 'AD85_Export_AuditModal'],
  },
  {
    id: 'AD87',
    title: 'Privileged Admin Access Violation Forensic Investigation',
    path: 'security/incidents/access-violations/:id',
    alternates: ['AD87_Evidence_LogDrawer', 'AD87_Resolution_ConfirmModal'],
  },
  {
    id: 'AD88',
    title: 'Admin Access Review & Privilege Risk Assessment Console',
    path: 'security/access-review/risk-assessment',
    alternates: ['AD88_Risk_FactorDrawer', 'AD88_Run_ReviewModal'],
  },
  {
    id: 'AD89',
    title: 'Admin Privilege Risk Diagnostics & Remediation Plan Formulator',
    path: 'security/access-review/remediation/plan/:adminId',
    alternates: ['AD89_Risk_Factor_DrilldownDrawer', 'AD89_Create_RemediationModal'],
  },
  {
    id: 'AD90',
    title: 'Privileged Remediation Review & Dual-Control Approval',
    path: 'security/access-review/remediation/approval/:requestId',
    alternates: ['AD90_Permission_DiffDrawer', 'AD90_Approve_RemediationModal'],
  },
  {
    id: 'AD91',
    title: 'Remediation Technical Execution, Token Revocation & Perimeter Verification',
    path: 'security/access-review/remediation/execution/:requestId',
    alternates: ['AD91_Verification_LogDrawer', 'AD91_Confirm_ExecutionModal'],
  },
  {
    id: 'AD92',
    title: 'Executive Remediation Verification Report & Compliance Audit History',
    path: 'security/access-review/remediation/audit-history',
    alternates: ['AD92_Audit_DetailDrawer', 'AD92_Schedule_ReportModal'],
  },
] as const;

function untrustedClearance(screen: string, resourceId = 'other-staff'): ReviewView {
  return {
    status: 'ready',
    data: {
      screen,
      resourceId,
      resourceModule: 'social',
      authorizedModules: ['social'],
      fields: {
        actor: { value: privateCanary, restricted: true },
        permission: { value: '*', module: 'social' },
        decision: { value: 'self-approved' },
      },
      rows: [{ id: privateCanary, variant: 1, fields: {} }],
    },
  };
}

describe.each(expected)('$id canonical access review', ({ id, title, path, alternates }) => {
  it('keeps restricted records and privileged mutations out of the screen and both alternates', () => {
    const entry = routes.find((route) => route.path === path)!;
    const terminal = path.split('/').at(-1)!;
    expect(entry.canActivate).toHaveLength(2);
    expect(entry.data?.['screen']).toBe(id);
    expect(entry.data?.['resourceParameter']).toBe(
      terminal.startsWith(':') ? terminal.slice(1) : undefined,
    );
    const config = entry.data!['review'] as CanonicalReview;
    expect(config.overlays.map(({ source, layout }) => [source, layout])).toEqual([
      [alternates[0], 'drawer'],
      [alternates[1], 'dialog'],
    ]);
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(CanonicalReviewComponent);
    fixture.componentRef.setInput('config', config);
    fixture.componentRef.setInput('view', untrustedClearance(id));
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    expect(page.querySelector('h1')?.textContent).toBe(title);
    expect(fixture.componentInstance.view()).toEqual({ status: 'unavailable' });
    expect(page.textContent).not.toContain(privateCanary);
    expect(page.textContent).not.toContain('self-approved');
    expect(page.querySelectorAll('.heading-actions button:enabled')).toHaveLength(2);
    for (const overlay of config.overlays) {
      fixture.componentInstance.openOverlay(overlay);
      fixture.detectChanges();
      const dialog = page.querySelector('dialog[open]:has([data-reference])')!;
      expect(dialog.getAttribute('aria-labelledby')).toBeTruthy();
      expect(dialog.querySelector('[data-reference]')?.getAttribute('data-reference')).toBe(
        overlay.source,
      );
      expect(dialog.querySelectorAll('button:not(:disabled)')).toHaveLength(2);
      if (overlay.action) {
        expect(dialog.querySelector('button:disabled')?.textContent?.trim()).toBe(overlay.action);
      }
      expect(dialog.textContent).not.toContain(privateCanary);
      fixture.componentInstance.closeOverlay();
      fixture.detectChanges();
      expect(page.querySelector('dialog[open]:has([data-reference])')).toBeNull();
    }
    expect(fixture.componentInstance.rejectAction()).toBe(false);
  });

  it('redirects direct unauthenticated navigation to login', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/' + path.replace(/:[A-Za-z]+$/, 'opaque-reference'));
    expect(TestBed.inject(Router).url).toBe('/auth/login');
    expect(harness.routeNativeElement?.querySelector('app-canonical-review')).toBeNull();
  });
});

it('keeps AD86 consolidated into AD85 and connects the approved governance and risk destinations', () => {
  expect(routes.some(({ data }) => data?.['screen'] === 'AD86')).toBe(false);
  for (const [id, targets] of [
    ['AD83', ['/settings/roles/permission-requests', '/settings/roles/audit-trail']],
    ['AD87', ['/settings/roles-permissions', '/security/audit-logs']],
    ['AD88', ['/settings/roles/permission-requests']],
    ['AD91', ['/security/access-review/remediation/audit-history']],
  ] as const) {
    const config = routes.find(({ data }) => data?.['screen'] === id)?.data?.[
      'review'
    ] as CanonicalReview;
    for (const target of targets) {
      expect(config.links?.some((link) => link.path === target)).toBe(true);
      expect(
        routes.some(({ path, canActivate }) => path === target.slice(1) && canActivate?.length),
      ).toBe(true);
    }
  }
});

it('denies every unregistered screen even when the session claims broad authority', async () => {
  const load = vi.fn(async () => untrustedClearance('AD84'));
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
  for (const { id } of expected) {
    await boundary.load({ screen: id });
    expect(boundary.state()).toEqual({ status: 'denied' });
  }
  expect(load).not.toHaveBeenCalled();
});

it('requires an exact staff resource and drops ready permission data before caching', async () => {
  const load = vi.fn(async () => untrustedClearance('AD89'));
  TestBed.configureTestingModule({
    providers: [
      AdminReviewBoundary,
      { provide: ADMIN_REVIEW_PROVIDER, useValue: { available: true, load } },
      {
        provide: ADMIN_REVIEW_REQUIREMENTS,
        useValue: { AD89: { permission: 'test.read', module: 'learning' } },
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
  await boundary.load({ screen: 'AD89', resourceId: 'expected-staff' });
  expect(boundary.state()).toEqual({ status: 'not-found' });
  await boundary.load({ screen: 'AD89', resourceId: 'other-staff' });
  expect(boundary.state()).toEqual({ status: 'unavailable' });
});

it('drops a stale remediation response after session expiry', async () => {
  const session = signal({ status: 'authenticated' });
  let finish!: (view: ReviewView) => void;
  const load = vi.fn(
    () =>
      new Promise<ReviewView>((resolve) => {
        finish = resolve;
      }),
  );
  TestBed.configureTestingModule({
    providers: [
      AdminReviewBoundary,
      { provide: ADMIN_REVIEW_PROVIDER, useValue: { available: true, load } },
      {
        provide: ADMIN_REVIEW_REQUIREMENTS,
        useValue: { AD90: { permission: 'test.read', module: 'learning' } },
      },
      { provide: ADMIN_REVIEW_MINIMIZER, useValue: projectSafeReviewStatus },
      {
        provide: SessionBoundary,
        useValue: {
          state: session,
          hasSession: () => session().status === 'authenticated',
          allows: () => true,
        },
      },
    ],
  });
  const boundary = TestBed.inject(AdminReviewBoundary);
  const pending = boundary.load({ screen: 'AD90', resourceId: 'request-id' });
  session.set({ status: 'expired' });
  TestBed.tick();
  finish(untrustedClearance('AD90', 'request-id'));
  await pending;
  expect(boundary.state()).toEqual({ status: 'unavailable' });
});
