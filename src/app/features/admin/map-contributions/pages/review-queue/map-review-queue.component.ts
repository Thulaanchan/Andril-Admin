import { MAP_REVIEW_POLICY } from '../../models/map-review-policy';
import { Component } from '@angular/core';
import { ReviewPresentation } from '../../../../../shared/components/review-presentation/review-presentation';
import { AdminShellComponent } from '../../../shell/layout/admin-shell.component';
import { ModalComponent } from '../../../../../shared/components/modal/modal.component';
import { EmptyStateComponent } from '../../../../../shared/components/empty-state/empty-state.component';
import { LoadingSkeletonComponent } from '../../../../../shared/components/loading-skeleton/loading-skeleton.component';
import { PaginationComponent } from '../../../../../shared/components/pagination/pagination.component';
@Component({
  selector: 'app-map-review-queue',
  standalone: true,
  imports: [
    AdminShellComponent,
    ModalComponent,
    EmptyStateComponent,
    LoadingSkeletonComponent,
    PaginationComponent,
  ],
  templateUrl: './map-review-queue.component.html',
  styleUrl: './map-review-queue.component.scss',
})
export class MapReviewQueueComponent extends ReviewPresentation {
  readonly policy = MAP_REVIEW_POLICY;
  override readonly requiredModule = 'hobbies' as const;
  constructor() {
    super();
    this.pageSize.set(6);
  }
}
