import { NgTemplateOutlet } from '@angular/common';
import { Component, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminShellComponent } from '../../../features/admin/shell/layout/admin-shell.component';
import { ModalComponent } from '../modal/modal.component';
import {
  OperationalReviewStateComponent,
  projectSafeReviewStatus,
} from '../operational-review-console/operational-review-state.component';
import { ReviewView } from '../review-presentation/review-view';
import { CanonicalReview, ReviewOverlay } from './canonical-review.model';

@Component({
  selector: 'app-canonical-review',
  imports: [
    NgTemplateOutlet,
    AdminShellComponent,
    ModalComponent,
    OperationalReviewStateComponent,
    RouterLink,
  ],
  templateUrl: './canonical-review.component.html',
  styleUrl: './canonical-review.component.scss',
})
export class CanonicalReviewComponent {
  readonly config = input.required<CanonicalReview>();
  readonly view = input<ReviewView, ReviewView>(
    { status: 'unavailable' },
    { transform: projectSafeReviewStatus },
  );
  readonly segmentTabs = input(false);
  readonly activeTab = input<'overview' | 'usage' | 'history'>('overview');
  readonly selectedStep = signal(0);
  readonly selectedView = signal(0);
  readonly overlay = signal<ReviewOverlay | null>(null);

  openOverlay(overlay: ReviewOverlay): void {
    if (this.config().overlays.includes(overlay)) this.overlay.set(overlay);
  }

  closeOverlay(): void {
    this.overlay.set(null);
  }

  rejectAction(): false {
    return false;
  }
}
