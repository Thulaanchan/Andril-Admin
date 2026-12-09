import { ReviewView } from '../../../../../shared/components/review-presentation/review-view';
import { projectReview } from '../../models/review-policy';
import { Component, input } from '@angular/core';
import { ReviewPresentation } from '../../../../../shared/components/review-presentation/review-presentation';
import { AdminShellComponent } from '../../../shell/layout/admin-shell.component';
import { ModalComponent } from '../../../../../shared/components/modal/modal.component';
import { EmptyStateComponent } from '../../../../../shared/components/empty-state/empty-state.component';
import { LoadingSkeletonComponent } from '../../../../../shared/components/loading-skeleton/loading-skeleton.component';

@Component({
  selector: 'app-flag-details',
  standalone: true,
  imports: [AdminShellComponent, ModalComponent, EmptyStateComponent, LoadingSkeletonComponent],
  templateUrl: './flag-details.component.html',
  styleUrl: './flag-details.component.scss',
})
export class FlagDetailsComponent extends ReviewPresentation {
  override readonly view = input<ReviewView, ReviewView>(
    { status: 'unavailable' },
    { transform: (raw) => projectReview(raw, raw?.data?.authorizedModules ?? []) },
  );
}
