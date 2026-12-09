import { ProtectedAdminReadComponent } from './protected-admin-read.component';
import { SupabaseAdminProvider } from '../../../../core/services/auth/supabase-admin-provider';
import { adminReads } from '../../../../core/services/auth/admin-reads';
import { PaymentsComponent } from '../../finance/pages/payments/payments.component';
import { XpRulesComponent } from '../../xp/pages/rules/xp-rules.component';
import { RewardLedgerComponent } from '../../flight-points/pages/reward-ledger/reward-ledger.component';
import { RefundReviewComponent } from '../../finance/refunds/pages/refund-review/refund-review.component';
import { projectReview as projectFinance } from '../../finance/models/review-policy';
import { projectReview as projectXp } from '../../xp/models/review-policy';
import { projectReview as projectFlight } from '../../flight-points/models/review-policy';
import { IncidentQueueComponent } from '../../live-streams/pages/incident-queue/incident-queue.component';
import { FlagDetailsComponent } from '../../ai-safety/pages/flag-details/flag-details.component';
import { FlagQueueComponent } from '../../ai-safety/pages/flag-queue/flag-queue.component';
import {
  ReviewView,
  minimizeReview,
} from '../../../../shared/components/review-presentation/review-view';
import { projectReview as projectAi } from '../../ai-safety/models/review-policy';
import { projectReview as projectCommunication } from '../../live-streams/models/review-policy';
import {
  Component,
  computed,
  effect,
  inject,
  reflectComponentType,
  Type,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { reviewResourceId } from './review-resource-id';
import { NgComponentOutlet } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { isModuleScope, ModuleScope } from '../../../../core/models/module-scope/module-scope';
import {
  AdminReviewBoundary,
  ADMIN_REVIEW_MINIMIZER,
} from '../../../../core/api/adapters/admin-review-boundary';
import { UserListComponent } from '../../users/pages/user-list/user-list.component';
import { UserDetailsComponent } from '../../users/pages/user-details/user-details.component';
import { RestrictionsComponent } from '../../users/pages/restrictions/restrictions.component';
import { PrivacyRequestsComponent } from '../../users/pages/privacy-requests/privacy-requests.component';
import { ModuleOverviewComponent } from '../../modules/pages/overview/module-overview.component';
import { ClassroomsComponent } from '../../groups/pages/classrooms/classrooms.component';
import { ClubsComponent } from '../../groups/pages/clubs/clubs.component';
import { ZonesComponent } from '../../groups/pages/zones/zones.component';
import { MapReviewQueueComponent } from '../../map-contributions/pages/review-queue/map-review-queue.component';
import { TriageComponent } from '../../safety/pages/triage/triage.component';
import { ReportsComponent } from '../../safety/pages/reports/reports.component';
import { ReportDetailsComponent } from '../../safety/pages/report-details/report-details.component';
import { NotificationsConsoleComponent } from '../../notifications/pages/console/notifications-console.component';
import { AnalyticsReportsComponent } from '../../analytics/pages/reports/analytics-reports.component';
import { projectReview as projectNotifications } from '../../notifications/services/notifications-review-policy';
import { projectReview as projectAnalytics } from '../../analytics/services/analytics-review-policy';
import { projectReview as projectSupport } from '../../support/services/support-review-policy';
import { SupportScreen } from '../../support/components/support-workspace/support-workspace.component';
import { SupportConsoleComponent } from '../../support/pages/console/support-console.component';
import { KnowledgeBaseComponent } from '../../support/pages/knowledge-base/knowledge-base.component';
import { UserFeedbackComponent } from '../../support/pages/feedback/user-feedback.component';
import { RolesComponent } from '../../access-control/pages/roles/roles.component';
import { projectRolesReview } from '../../access-control/services/roles-review-policy';
import { SystemHealthComponent } from '../../monitoring/pages/system-health/system-health.component';
import { HealthMonitoringComponent } from '../../monitoring/pages/health-monitoring/health-monitoring.component';
import { BackupRecoveryComponent } from '../../monitoring/pages/backup-recovery/backup-recovery.component';
import { IntegrationManagementComponent } from '../../monitoring/pages/integration-management/integration-management.component';
import { ThreatMonitoringComponent } from '../../security/pages/threat-monitoring/threat-monitoring.component';
import { IncidentInvestigationComponent } from '../../security/pages/incident-investigation/incident-investigation.component';
import { projectSecurityObservabilityReview } from '../../security/services/security-observability-review-policy';
import { projectSettingsReview } from '../../monitoring/services/settings-review-policy';
import { AuditLogListComponent } from '../../audit-logs/pages/audit-log-list/audit-log-list.component';
import { projectAuditReview } from '../../audit-logs/services/audit-review-policy';
import { AdminProfileComponent } from '../../security/pages/admin-profile/admin-profile.component';
import { projectProfileReview } from '../../security/services/profile-review-policy';
@Component({
  selector: 'app-admin-review-route',
  standalone: true,
  imports: [NgComponentOutlet, ProtectedAdminReadComponent],
  providers: [
    AdminReviewBoundary,
    {
      provide: ADMIN_REVIEW_MINIMIZER,
      useFactory: () => {
        const screen = inject(ActivatedRoute).snapshot.data['screen'];
        return screen === 'AD23'
          ? projectNotifications
          : screen === 'AD24'
            ? projectAnalytics
            : ['AD40', 'AD42', 'AD43'].includes(screen)
              ? (view: ReviewView) => projectSupport(view, screen as SupportScreen)
              : screen === 'AD18' || screen === 'AD29'
                ? projectFinance
                : screen === 'AD19'
                  ? projectXp
                  : screen === 'AD20'
                    ? projectFlight
                    : screen === 'AD15' || screen === 'AD16'
                      ? projectAi
                      : screen === 'AD17'
                        ? projectCommunication
                        : screen === 'AD25'
                          ? projectRolesReview
                          : screen === 'AD26' ||
                              screen === 'AD34' ||
                              screen === 'AD35' ||
                              screen === 'AD39'
                            ? projectSettingsReview
                            : screen === 'AD36' || screen === 'AD37'
                              ? projectSecurityObservabilityReview
                              : screen === 'AD27'
                                ? projectAuditReview
                                : screen === 'AD28'
                                  ? projectProfileReview
                                  : minimizeReview;
      },
    },
  ],
  template: `
    @if (protectedRead; as read) {
      <app-protected-admin-read [read]="read" />
    } @else {
      <ng-container *ngComponentOutlet="component; inputs: outletInputs()" />
    }
  `,
})
export class AdminReviewRouteComponent {
  readonly boundary = inject(AdminReviewBoundary);
  private readonly route = inject(ActivatedRoute);
  private readonly provider = inject(SupabaseAdminProvider);
  readonly protectedRead = (['health', 'grantAudit'] as const).find(
    (read) =>
      this.route.snapshot.routeConfig?.path === adminReads[read].route &&
      (read === 'health' || this.provider.readEnabled(read)),
  );
  private readonly params = toSignal(this.route.paramMap, { requireSync: true });
  private readonly requiresResource =
    this.route.snapshot.data['requiresResource'] === true ||
    this.route.snapshot.routeConfig?.path?.includes('/:id');
  private readonly resourceId = computed(() => reviewResourceId(this.params().get('id')));
  readonly screen = this.route.snapshot.data['screen'] as string;
  private readonly requestModuleScope: ModuleScope | undefined =
    this.screen === 'AD14' && isModuleScope(this.route.snapshot.data['moduleScope'])
      ? this.route.snapshot.data['moduleScope']
      : undefined;
  readonly component: Type<unknown> = (
    {
      AD04: UserListComponent,
      AD05: UserDetailsComponent,
      AD06: RestrictionsComponent,
      AD31: PrivacyRequestsComponent,
      AD07: ModuleOverviewComponent,
      AD08: ClassroomsComponent,
      AD09: ClubsComponent,
      AD11: ZonesComponent,
      AD10: MapReviewQueueComponent,
      AD12: TriageComponent,
      AD13: ReportsComponent,
      AD14: ReportDetailsComponent,
      AD17: IncidentQueueComponent,
      AD16: FlagDetailsComponent,
      AD18: PaymentsComponent,
      AD19: XpRulesComponent,
      AD20: RewardLedgerComponent,
      AD29: RefundReviewComponent,
      AD15: FlagQueueComponent,
      AD23: NotificationsConsoleComponent,
      AD24: AnalyticsReportsComponent,
      AD40: SupportConsoleComponent,
      AD42: KnowledgeBaseComponent,
      AD43: UserFeedbackComponent,
      AD25: RolesComponent,
      AD26: SystemHealthComponent,
      AD27: AuditLogListComponent,
      AD28: AdminProfileComponent,
      AD34: HealthMonitoringComponent,
      AD35: BackupRecoveryComponent,
      AD36: ThreatMonitoringComponent,
      AD37: IncidentInvestigationComponent,
      AD39: IntegrationManagementComponent,
    } as Record<string, Type<unknown>>
  )[this.screen];
  private readonly acceptsResource = reflectComponentType(this.component)?.inputs.some(
    (entry) => entry.templateName === 'resourceId',
  );
  readonly outletInputs = computed(() => {
    const resourceId = this.resourceId();
    const view: ReviewView =
      this.requiresResource && !resourceId ? { status: 'not-found' } : this.boundary.state();
    return this.acceptsResource
      ? {
          view,
          resourceId,
          ...(this.requestModuleScope ? { moduleScope: this.requestModuleScope } : {}),
        }
      : { view };
  });

  constructor() {
    if (this.protectedRead) return;
    effect(() => {
      const resourceId = this.resourceId();
      untracked(() => {
        this.boundary.clear();
        if (this.requiresResource && !resourceId) return;
        void this.boundary.load({
          screen: this.screen,
          ...(resourceId ? { resourceId } : {}),
          ...(this.requestModuleScope ? { moduleScope: this.requestModuleScope } : {}),
        });
      });
    });
  }
}
