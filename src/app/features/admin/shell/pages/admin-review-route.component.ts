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
import { minimizeReview } from '../../../../shared/components/review-presentation/review-view';
import { projectReview as projectAi } from '../../ai-safety/models/review-policy';
import { projectReview as projectCommunication } from '../../live-streams/models/review-policy';
import { Component, inject, Type } from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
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
@Component({
  selector: 'app-admin-review-route',
  standalone: true,
  imports: [NgComponentOutlet],
  providers: [
    AdminReviewBoundary,
    {
      provide: ADMIN_REVIEW_MINIMIZER,
      useFactory: () => {
        const screen = inject(ActivatedRoute).snapshot.data['screen'];
        return screen === 'AD18' || screen === 'AD29'
          ? projectFinance
          : screen === 'AD19'
            ? projectXp
            : screen === 'AD20'
              ? projectFlight
              : screen === 'AD15' || screen === 'AD16'
                ? projectAi
                : screen === 'AD17'
                  ? projectCommunication
                  : minimizeReview;
      },
    },
  ],
  template: `<ng-container
    *ngComponentOutlet="component; inputs: { view: boundary.state(), resourceId: resourceId }"
  />`,
})
export class AdminReviewRouteComponent {
  readonly boundary = inject(AdminReviewBoundary);
  private readonly route = inject(ActivatedRoute);
  readonly resourceId =
    this.route.snapshot.paramMap.get('id') ?? this.route.snapshot.queryParamMap.get('case');
  readonly screen = this.route.snapshot.data['screen'] as string;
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
    } as Record<string, Type<unknown>>
  )[this.screen];
  constructor() {
    void this.boundary.load({
      screen: this.screen,
      ...(this.resourceId ? { resourceId: this.resourceId } : {}),
    });
  }
}
