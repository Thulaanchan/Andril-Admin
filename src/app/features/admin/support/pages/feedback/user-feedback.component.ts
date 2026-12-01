import { Component, input } from '@angular/core';
import { ReviewView } from '../../../../../shared/components/review-presentation/review-view';
import { projectReview } from '../../services/support-review-policy';
import { SupportWorkspaceComponent } from '../../components/support-workspace/support-workspace.component';

@Component({
  selector: 'app-user-feedback',
  standalone: true,
  imports: [SupportWorkspaceComponent],
  template: '<app-support-workspace screen="AD43" [view]="view()" />',
})
export class UserFeedbackComponent {
  readonly view = input<ReviewView, ReviewView>(
    { status: 'unavailable' },
    { transform: (raw) => projectReview(raw, 'AD43') },
  );
}
