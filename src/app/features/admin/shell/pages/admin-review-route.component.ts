import { Component, inject, Type } from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { AdminReviewBoundary } from '../../../../core/api/adapters/admin-review-boundary';
import { UserListComponent } from '../../users/pages/user-list/user-list.component';
import { UserDetailsComponent } from '../../users/pages/user-details/user-details.component';
import { RestrictionsComponent } from '../../users/pages/restrictions/restrictions.component';
import { PrivacyRequestsComponent } from '../../users/pages/privacy-requests/privacy-requests.component';
import { ModuleOverviewComponent } from '../../modules/pages/overview/module-overview.component';
import { ClassroomsComponent } from '../../groups/pages/classrooms/classrooms.component';
import { ClubsComponent } from '../../groups/pages/clubs/clubs.component';
import { ZonesComponent } from '../../groups/pages/zones/zones.component';
import { MapReviewQueueComponent } from '../../map-contributions/pages/review-queue/map-review-queue.component';
@Component({
  selector: 'app-admin-review-route',
  standalone: true,
  imports: [NgComponentOutlet],
  providers: [AdminReviewBoundary],
  template: `<ng-container
    *ngComponentOutlet="component; inputs: { view: boundary.state(), resourceId: resourceId }"
  />`,
})
export class AdminReviewRouteComponent {
  readonly boundary = inject(AdminReviewBoundary);
  private readonly route = inject(ActivatedRoute);
  readonly resourceId = this.route.snapshot.paramMap.get('id');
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
    } as Record<string, Type<unknown>>
  )[this.screen];
  constructor() {
    void this.boundary.load({
      screen: this.screen,
      ...(this.resourceId ? { resourceId: this.resourceId } : {}),
    });
  }
}
