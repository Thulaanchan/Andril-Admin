import { ReviewView } from '../../../../../shared/components/review-presentation/review-view';
import { projectReview } from '../../models/review-policy';
import { Component, input } from '@angular/core';
import { ReviewPresentation } from '../../../../../shared/components/review-presentation/review-presentation';
import { AdminShellComponent } from '../../../shell/layout/admin-shell.component';
import { ModalComponent } from '../../../../../shared/components/modal/modal.component';
import { EmptyStateComponent } from '../../../../../shared/components/empty-state/empty-state.component';
import { LoadingSkeletonComponent } from '../../../../../shared/components/loading-skeleton/loading-skeleton.component';
@Component({
  selector: 'app-incident-queue',
  standalone: true,
  imports: [AdminShellComponent, ModalComponent, EmptyStateComponent, LoadingSkeletonComponent],
  templateUrl: './incident-queue.component.html',
  styleUrl: './incident-queue.component.scss',
})
export class IncidentQueueComponent extends ReviewPresentation {
  constructor() {
    super();
    this.selectChannel('chat');
  }
  override readonly view = input<ReviewView, ReviewView>(
    { status: 'unavailable' },
    { transform: (raw) => projectReview(raw, raw?.data?.authorizedModules ?? []) },
  );
  metric(key: string): number | null {
    const value = Number(this.minimized().data?.fields[key]?.value);
    return Number.isFinite(value) && value >= 0 && value <= 512 ? value : null;
  }
  selectChannel(kind: 'chat' | 'live-stream' | 'call'): void {
    this.selectedTab.set(
      {
        chat: 'Chat Misconduct Queue',
        'live-stream': 'Live Stream Safety Flags',
        call: 'Call Disputes',
      }[kind],
    );
    this.page.set(1);
  }
}
