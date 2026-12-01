import { ReviewView } from '../../../../../shared/components/review-presentation/review-view';
import { projectReview } from '../../models/review-policy';
import { Component, input } from '@angular/core';
import { ReviewPresentation } from '../../../../../shared/components/review-presentation/review-presentation';
import { AdminShellComponent } from '../../../shell/layout/admin-shell.component';
import { ModalComponent } from '../../../../../shared/components/modal/modal.component';
import { EmptyStateComponent } from '../../../../../shared/components/empty-state/empty-state.component';
import { LoadingSkeletonComponent } from '../../../../../shared/components/loading-skeleton/loading-skeleton.component';
@Component({
  selector: 'app-flag-queue',
  standalone: true,
  imports: [AdminShellComponent, ModalComponent, EmptyStateComponent, LoadingSkeletonComponent],
  templateUrl: './flag-queue.component.html',
  styleUrl: './flag-queue.component.scss',
})
export class FlagQueueComponent extends ReviewPresentation {
  override readonly view = input<ReviewView, ReviewView>(
    { status: 'unavailable' },
    { transform: (raw) => projectReview(raw, raw?.data?.authorizedModules ?? []) },
  );
  metric(key: string): number | null {
    const raw = this.minimized().data?.fields[key]?.value;
    if (!raw?.trim()) return null;
    const value = Number(raw);
    return Number.isFinite(value) && value >= 0 && value <= 512 ? value : null;
  }
}
