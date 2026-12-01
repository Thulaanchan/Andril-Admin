import { ReviewView } from '../../../../../../shared/components/review-presentation/review-view';
import { projectReview } from '../../../models/review-policy';
import { Component, input, effect, untracked } from '@angular/core';
import { ReviewPresentation } from '../../../../../../shared/components/review-presentation/review-presentation';
import { AdminShellComponent } from '../../../../shell/layout/admin-shell.component';
import { ModalComponent } from '../../../../../../shared/components/modal/modal.component';
import { EmptyStateComponent } from '../../../../../../shared/components/empty-state/empty-state.component';
import { LoadingSkeletonComponent } from '../../../../../../shared/components/loading-skeleton/loading-skeleton.component';
@Component({
  selector: 'app-refund-review',
  standalone: true,
  imports: [AdminShellComponent, ModalComponent, EmptyStateComponent, LoadingSkeletonComponent],
  templateUrl: './refund-review.component.html',
  styleUrl: './refund-review.component.scss',
})
export class RefundReviewComponent extends ReviewPresentation {
  override readonly view = input<ReviewView, ReviewView>(
    { status: 'unavailable' },
    { transform: (raw) => projectReview(raw, raw?.data?.authorizedModules ?? [], 'AD29') },
  );
  constructor() {
    super();
    effect(() => {
      const id = this.reviewResource();
      const rows = this.filteredRows();
      if (id && !rows.some((row) => row.id === id))
        untracked(() => {
          this.reviewOpen.set(false);
          this.reviewResource.set('');
        });
    });
  }
  override openReview(label: string, id = ''): void {
    if (id && !this.filteredRows().some((row) => row.id === id)) return;
    super.openReview(label, id);
  }
}
