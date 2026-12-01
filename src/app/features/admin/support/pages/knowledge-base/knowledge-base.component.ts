import { Component, input } from '@angular/core';
import { ReviewView } from '../../../../../shared/components/review-presentation/review-view';
import { projectReview } from '../../services/support-review-policy';
import { SupportWorkspaceComponent } from '../../components/support-workspace/support-workspace.component';

@Component({
  selector: 'app-knowledge-base',
  standalone: true,
  imports: [SupportWorkspaceComponent],
  template: '<app-support-workspace screen="AD42" [view]="view()" />',
})
export class KnowledgeBaseComponent {
  readonly view = input<ReviewView, ReviewView>(
    { status: 'unavailable' },
    { transform: (raw) => projectReview(raw, 'AD42') },
  );
}
