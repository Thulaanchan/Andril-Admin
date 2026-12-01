import { Component, input } from '@angular/core';
import { ReviewView } from '../../../../../shared/components/review-presentation/review-view';
import { projectReview } from '../../services/support-review-policy';
import { SupportWorkspaceComponent } from '../../components/support-workspace/support-workspace.component';

@Component({
  selector: 'app-support-console',
  standalone: true,
  imports: [SupportWorkspaceComponent],
  template: '<app-support-workspace screen="AD40" [view]="view()" [resourceId]="resourceId()" />',
})
export class SupportConsoleComponent {
  readonly view = input<ReviewView, ReviewView>(
    { status: 'unavailable' },
    { transform: (raw) => projectReview(raw, 'AD40') },
  );
  readonly resourceId = input<string | null>(null);
}
