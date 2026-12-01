import { SearchInputComponent } from '../../../../../shared/components/search-input/search-input.component';
import { Component } from '@angular/core';
import { ReviewPresentation } from '../../../../../shared/components/review-presentation/review-presentation';
import { AdminShellComponent } from '../../../shell/layout/admin-shell.component';
import { ModalComponent } from '../../../../../shared/components/modal/modal.component';
import { EmptyStateComponent } from '../../../../../shared/components/empty-state/empty-state.component';
import { LoadingSkeletonComponent } from '../../../../../shared/components/loading-skeleton/loading-skeleton.component';
import { PaginationComponent } from '../../../../../shared/components/pagination/pagination.component';
@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [
    SearchInputComponent,
    AdminShellComponent,
    ModalComponent,
    EmptyStateComponent,
    LoadingSkeletonComponent,
    PaginationComponent,
  ],
  templateUrl: './reports.component.html',
  styleUrl: './reports.component.scss',
})
export class ReportsComponent extends ReviewPresentation {
  constructor() {
    super();
    this.pageSize.set(10);
  }
}
