import { RouterLink } from '@angular/router';
import { Component, input, signal } from '@angular/core';
import { AdminShellComponent } from '../../../shell/layout/admin-shell.component';
import { ModalComponent } from '../../../../../shared/components/modal/modal.component';
import { ReviewView } from '../../../../../shared/components/review-presentation/review-view';
import { projectReview } from '../../services/notifications-review-policy';

@Component({
  selector: 'app-notifications-console',
  standalone: true,
  imports: [AdminShellComponent, ModalComponent, RouterLink],
  templateUrl: './notifications-console.component.html',
  styleUrl: './notifications-console.component.scss',
})
export class NotificationsConsoleComponent {
  readonly view = input<ReviewView, ReviewView>(
    { status: 'unavailable' },
    { transform: (raw) => projectReview(raw, [], 'AD23') },
  );
  readonly previewOpen = signal(false);
  readonly metrics = [
    'Dispatched notices today',
    'Security and policy notices',
    'Premium expiry reminders',
    'Delivery status',
  ];
  readonly modules = ['All modules', 'Learning', 'Hobbies', 'Social'];

  stateMessage(): string {
    switch (this.view().status) {
      case 'loading':
        return 'Loading an authorized notification review.';
      case 'empty':
        return 'No authorized notification records are available for this view.';
      case 'denied':
        return 'Notification review is not authorized for this session.';
      case 'error':
        return 'Notification review could not be loaded. Details are withheld.';
      case 'not-found':
        return 'The requested notification was not found.';
      default:
        return 'Notification records and delivery status are unavailable. No notice has been created or sent.';
    }
  }
}
