import { Component } from '@angular/core';
import { ReviewPresentation } from '../../../../../shared/components/review-presentation/review-presentation';
import { AdminShellComponent } from '../../../shell/layout/admin-shell.component';
import { ModalComponent } from '../../../../../shared/components/modal/modal.component';
import { EmptyStateComponent } from '../../../../../shared/components/empty-state/empty-state.component';
import { LoadingSkeletonComponent } from '../../../../../shared/components/loading-skeleton/loading-skeleton.component';
@Component({
  selector: 'app-report-details',
  standalone: true,
  imports: [AdminShellComponent, ModalComponent, EmptyStateComponent, LoadingSkeletonComponent],
  templateUrl: './report-details.component.html',
  styleUrl: './report-details.component.scss',
})
export class ReportDetailsComponent extends ReviewPresentation {}
