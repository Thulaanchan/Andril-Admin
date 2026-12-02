import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminShellComponent } from '../../../shell/layout/admin-shell.component';
import { ReviewView } from '../../../../../shared/components/review-presentation/review-view';
import { projectReview } from '../../services/analytics-review-policy';

@Component({
  selector: 'app-analytics-reports',
  standalone: true,
  imports: [AdminShellComponent, RouterLink],
  templateUrl: './analytics-reports.component.html',
  styleUrl: './analytics-reports.component.scss',
})
export class AnalyticsReportsComponent {
  readonly view = input<ReviewView, ReviewView>(
    { status: 'unavailable' },
    { transform: (raw) => projectReview(raw, [], 'AD24') },
  );
  readonly modules = ['Learning', 'Hobbies', 'Social'];
  readonly domains = [
    'Learning: Academic Progression',
    'Hobbies: Map Exploration',
    'Social: Mutual Connections',
    'Trust & Safety: Case Review',
    'Premium & Finance (Privileged)',
  ];

  stateMessage(): string {
    switch (this.view().status) {
      case 'loading':
        return 'Loading an authorized aggregate review.';
      case 'empty':
        return 'No approved aggregate results are available for this view.';
      case 'denied':
        return 'Aggregate analytics are not authorized for this session.';
      case 'error':
        return 'Analytics could not be loaded. Details are withheld.';
      case 'not-found':
        return 'The requested report was not found.';
      default:
        return 'Metric definitions, aggregate authority and reporting data are unavailable.';
    }
  }
}
