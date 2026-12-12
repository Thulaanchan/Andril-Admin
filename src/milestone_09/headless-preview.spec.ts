import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import type { ComponentFixture } from '@angular/core/testing';
import { LoginFormComponent } from '../app/features/auth/components/login-form/login-form.component';
import { VerificationPageComponent } from '../app/features/auth/pages/verification/verification-page.component';
import { DashboardOverviewComponent } from '../app/features/admin/dashboard/pages/overview/dashboard-overview.component';
import { UserListComponent } from '../app/features/admin/users/pages/user-list/user-list.component';
import { UserDetailsComponent } from '../app/features/admin/users/pages/user-details/user-details.component';
import { TriageComponent } from '../app/features/admin/safety/pages/triage/triage.component';
import { ReportDetailsComponent } from '../app/features/admin/safety/pages/report-details/report-details.component';
import { ClubsComponent } from '../app/features/admin/groups/pages/clubs/clubs.component';
import { MapReviewQueueComponent } from '../app/features/admin/map-contributions/pages/review-queue/map-review-queue.component';
import { XpRulesComponent } from '../app/features/admin/xp/pages/rules/xp-rules.component';
import { NotificationsConsoleComponent } from '../app/features/admin/notifications/pages/console/notifications-console.component';
import { UnauthorizedPageComponent } from '../app/features/errors/unauthorized-page/unauthorized-page.component';
import { DASHBOARD_FIXTURE } from '../../tests/fixtures/dashboard.fixture';
import { AD04_FIXTURE } from '../../tests/fixtures/ad04.fixture';
import { AD05_FIXTURE } from '../../tests/fixtures/ad05.fixture';
import { AD12_FIXTURE } from '../../tests/fixtures/ad12.fixture';
import { AD14_FIXTURE } from '../../tests/fixtures/ad14.fixture';
import { AD09_FIXTURE } from '../../tests/fixtures/ad09.fixture';
import { AD19_FIXTURE } from '../../tests/fixtures/ad19.fixture';

export const MILESTONE_09_PREVIEW_FILES = [
  'admin_login_unavailable.png',
  'admin_login_ready.png',
  'admin_mfa_unavailable.png',
  'admin_mfa_challenge_fixture.png',
  'admin_dashboard_fixture.png',
  'admin_dashboard_permission_denied.png',
  'admin_dashboard_loading.png',
  'admin_dashboard_empty.png',
  'admin_user_list_fixture.png',
  'admin_user_details_fixture.png',
  'admin_moderation_triage_fixture.png',
  'admin_social_report_review_fixture.png',
  'admin_hobbies_clubs_review_fixture.png',
  'admin_map_contributions_idle.png',
  'admin_economy_policy_status_fixture.png',
  'admin_notifications_unavailable.png',
  'admin_access_denied.png',
  'admin_session_expired.png',
] as const;

const repositoryRoot =
  (globalThis as { process?: { cwd: () => string } }).process?.cwd() ?? '';

function collectStyles(): string {
  return Array.from(document.querySelectorAll('style'))
    .map((node) => node.outerHTML)
    .join('\n');
}

async function captureComponentPreview(fixture: ComponentFixture<unknown>, fileName: string) {
  fixture.detectChanges();
  const hostHtml = (fixture.nativeElement as HTMLElement).outerHTML;
  // @ts-expect-error Node-side capture helper (Vitest runtime only).
  const { captureAdminPreview, validatePngFile } = await import('../../tools/milestone-09-preview-capture.mjs');
  const pngPath = captureAdminPreview({
    hostHtml,
    styles: collectStyles(),
    fileName,
    repositoryRoot,
  });
  validatePngFile(pngPath, { width: 1280, height: 900 });
}

describe('Milestone 09 headless Admin previews', () => {
  it(
    'captures authentication, dashboard, moderation and governance presentations',
    async () => {
      expect(repositoryRoot).toContain('Admin');

      const loginUnavailable = TestBed.createComponent(LoginFormComponent);
      loginUnavailable.componentRef.setInput('available', false);
      await captureComponentPreview(loginUnavailable, 'admin_login_unavailable.png');

      const loginReady = TestBed.createComponent(LoginFormComponent);
      loginReady.componentRef.setInput('available', true);
      await captureComponentPreview(loginReady, 'admin_login_ready.png');

      const mfaUnavailable = TestBed.createComponent(VerificationPageComponent);
      await captureComponentPreview(mfaUnavailable, 'admin_mfa_unavailable.png');

      const mfaChallenge = TestBed.createComponent(VerificationPageComponent);
      mfaChallenge.componentRef.setInput('view', 'challenge');
      mfaChallenge.componentRef.setInput('challenge', {
        label: 'Fixture MFA challenge',
        destination: 'fixture-destination',
        length: 6,
        alphabet: 'numeric',
        expiresAt: Date.now() + 60_000,
        resendAt: Date.now(),
      });
      await captureComponentPreview(mfaChallenge, 'admin_mfa_challenge_fixture.png');

      const dashboardFixture = TestBed.createComponent(DashboardOverviewComponent);
      dashboardFixture.componentRef.setInput('view', DASHBOARD_FIXTURE);
      await captureComponentPreview(dashboardFixture, 'admin_dashboard_fixture.png');

      const dashboardDenied = TestBed.createComponent(DashboardOverviewComponent);
      dashboardDenied.componentRef.setInput('view', { ...DASHBOARD_FIXTURE, status: 'denied' });
      await captureComponentPreview(dashboardDenied, 'admin_dashboard_permission_denied.png');

      const dashboardLoading = TestBed.createComponent(DashboardOverviewComponent);
      dashboardLoading.componentRef.setInput('view', { status: 'loading' });
      await captureComponentPreview(dashboardLoading, 'admin_dashboard_loading.png');

      const dashboardEmpty = TestBed.createComponent(DashboardOverviewComponent);
      dashboardEmpty.componentRef.setInput('view', { status: 'empty' });
      await captureComponentPreview(dashboardEmpty, 'admin_dashboard_empty.png');

      const users = TestBed.createComponent(UserListComponent);
      users.componentRef.setInput('view', AD04_FIXTURE);
      await captureComponentPreview(users, 'admin_user_list_fixture.png');

      const userDetails = TestBed.createComponent(UserDetailsComponent);
      userDetails.componentRef.setInput('view', AD05_FIXTURE);
      await captureComponentPreview(userDetails, 'admin_user_details_fixture.png');

      const moderation = TestBed.createComponent(TriageComponent);
      moderation.componentRef.setInput('view', AD12_FIXTURE);
      await captureComponentPreview(moderation, 'admin_moderation_triage_fixture.png');

      const socialReview = TestBed.createComponent(ReportDetailsComponent);
      socialReview.componentRef.setInput('view', AD14_FIXTURE);
      socialReview.componentRef.setInput('moduleScope', 'social');
      await captureComponentPreview(socialReview, 'admin_social_report_review_fixture.png');

      const hobbiesReview = TestBed.createComponent(ClubsComponent);
      hobbiesReview.componentRef.setInput('view', AD09_FIXTURE);
      await captureComponentPreview(hobbiesReview, 'admin_hobbies_clubs_review_fixture.png');

      const mapReview = TestBed.createComponent(MapReviewQueueComponent);
      await captureComponentPreview(mapReview, 'admin_map_contributions_idle.png');

      const policyStatus = TestBed.createComponent(XpRulesComponent);
      policyStatus.componentRef.setInput('view', AD19_FIXTURE);
      policyStatus.componentRef.setInput('policyStatusOnly', true);
      await captureComponentPreview(policyStatus, 'admin_economy_policy_status_fixture.png');

      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        imports: [NotificationsConsoleComponent],
        providers: [provideRouter([])],
      });
      const notifications = TestBed.createComponent(NotificationsConsoleComponent);
      notifications.componentRef.setInput('view', { status: 'unavailable' });
      await captureComponentPreview(notifications, 'admin_notifications_unavailable.png');

      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        imports: [UnauthorizedPageComponent],
        providers: [provideRouter([]), { provide: ActivatedRoute, useValue: { snapshot: { data: {} } } }],
      });
      await captureComponentPreview(TestBed.createComponent(UnauthorizedPageComponent), 'admin_access_denied.png');

      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        imports: [UnauthorizedPageComponent],
        providers: [
          provideRouter([]),
          { provide: ActivatedRoute, useValue: { snapshot: { data: { reason: 'expired' } } } },
        ],
      });
      await captureComponentPreview(TestBed.createComponent(UnauthorizedPageComponent), 'admin_session_expired.png');

      // @ts-expect-error Node-side capture helper (Vitest runtime only).
      const { assertExpectedPreviewSet } = await import('../../tools/milestone-09-preview-capture.mjs');
      assertExpectedPreviewSet(repositoryRoot, MILESTONE_09_PREVIEW_FILES);
    },
    180_000,
  );
});