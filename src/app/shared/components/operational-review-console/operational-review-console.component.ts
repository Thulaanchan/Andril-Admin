import { Component, input, output, signal } from '@angular/core';
import { AdminShellComponent } from '../../../features/admin/shell/layout/admin-shell.component';
import { ModalComponent } from '../modal/modal.component';
import { ReviewView } from '../review-presentation/review-view';
import {
  OperationalReviewStateComponent,
  projectSafeReviewStatus,
} from './operational-review-state.component';

export interface OperationalPanel {
  readonly title: string;
  readonly description: string;
  readonly span?: 'normal' | 'main' | 'side' | 'wide';
  readonly columns?: readonly string[];
}
export interface OperationalAction {
  readonly key: string;
  readonly label: string;
}
export interface OperationalScreenConfig {
  readonly screenId: string;
  readonly title: string;
  readonly activeNavigation: string;
  readonly breadcrumbs: readonly string[];
  readonly metrics: readonly string[];
  readonly panels: readonly OperationalPanel[];
  readonly actions: readonly OperationalAction[];
  readonly detailActionLabel: string;
  readonly dialogHeading: string;
  readonly dialogMessage: string;
}

@Component({
  selector: 'app-operational-review-console',
  standalone: true,
  imports: [AdminShellComponent, ModalComponent, OperationalReviewStateComponent],
  templateUrl: './operational-review-console.component.html',
  styleUrl: './operational-review-console.component.scss',
})
export class OperationalReviewConsoleComponent {
  readonly config = input.required<OperationalScreenConfig>();
  readonly view = input<ReviewView, ReviewView>(
    { status: 'unavailable' },
    { transform: projectSafeReviewStatus },
  );
  readonly actionAttempted = output<string>();
  readonly detailsOpen = signal(false);

  openDetails(): void {
    this.detailsOpen.set(true);
  }
  closeDetails(): void {
    this.detailsOpen.set(false);
  }
  rejectAction(action: string): false {
    this.actionAttempted.emit(action);
    return false;
  }
}
