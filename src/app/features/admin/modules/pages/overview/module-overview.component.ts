import { Component } from '@angular/core';
import { ReviewPresentation } from '../../../../../shared/components/review-presentation/review-presentation';
import { AdminShellComponent } from '../../../shell/layout/admin-shell.component';
import { ModalComponent } from '../../../../../shared/components/modal/modal.component';
import { EmptyStateComponent } from '../../../../../shared/components/empty-state/empty-state.component';
import { LoadingSkeletonComponent } from '../../../../../shared/components/loading-skeleton/loading-skeleton.component';
@Component({
  selector: 'app-module-overview',
  standalone: true,
  imports: [AdminShellComponent, ModalComponent, EmptyStateComponent, LoadingSkeletonComponent],
  templateUrl: './module-overview.component.html',
  styleUrl: './module-overview.component.scss',
})
export class ModuleOverviewComponent extends ReviewPresentation {
  distributionPercent(key: string): number | null {
    const value = this.text(key).trim();
    if (value === '0') return 0;

    // A distribution requires an explicit percentage or an explicit zero.
    const match = value.match(/^(?:(?:\d+(?:,\d{3})* MAU) \((\d+(?:\.\d+)?)%\)|(\d+(?:\.\d+)?)%)$/);
    if (!match) return null;
    const percent = Number(match[1] ?? match[2]);
    return percent <= 100 ? percent : null;
  }
}
