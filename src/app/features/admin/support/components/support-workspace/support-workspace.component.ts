import { Component, computed, input } from '@angular/core';
import { AdminShellComponent } from '../../../shell/layout/admin-shell.component';
import { ReviewView } from '../../../../../shared/components/review-presentation/review-view';

export type SupportScreen = 'AD40' | 'AD42' | 'AD43';

@Component({
  selector: 'app-support-workspace',
  standalone: true,
  imports: [AdminShellComponent],
  templateUrl: './support-workspace.component.html',
  styleUrl: './support-workspace.component.scss',
})
export class SupportWorkspaceComponent {
  readonly screen = input<SupportScreen>('AD40');
  readonly view = input<ReviewView>({ status: 'unavailable' });
  readonly resourceId = input<string | null>(null);
  readonly title = computed(() => {
    switch (this.screen()) {
      case 'AD42':
        return 'Knowledge Base Management Console';
      case 'AD43':
        return 'User Feedback Management Console';
      default:
        return 'Admin Support & Help Center Console';
    }
  });
  readonly activeNavigation = computed(() => {
    switch (this.screen()) {
      case 'AD42':
        return 'knowledge-base';
      case 'AD43':
        return 'user-feedback';
      default:
        return 'support';
    }
  });
  readonly metrics = computed(() => {
    switch (this.screen()) {
      case 'AD42':
        return ['Article catalog', 'Article views', 'Helpful rating', 'Drafts and review'];
      case 'AD43':
        return [
          'Feedback entries',
          'Average user rating',
          'Submitted ratings',
          'Roadmap candidates',
        ];
      default:
        return [
          'Open tickets',
          'Resolved tickets',
          'Response time',
          'User satisfaction',
          'Knowledge base',
        ];
    }
  });
  readonly productModules = ['Learning', 'Hobbies', 'Social'];
  readonly categories = ['Public help', 'Account and privacy', 'Learning', 'Hobbies', 'Social'];
  readonly feedbackTypes = [
    'All feedback',
    'Ratings & reviews',
    'Feature requests',
    'Suggestions',
    'Bug reports',
  ];

  stateMessage(): string {
    switch (this.view().status) {
      case 'loading':
        return 'Loading an authorized support review.';
      case 'empty':
        return 'No approved records are available for this view.';
      case 'denied':
        return 'This support resource is not authorized for the current session.';
      case 'error':
        return 'Support data could not be loaded. Details are withheld.';
      case 'not-found':
        return 'The requested support resource was not found.';
      default:
        return 'Support records and resource authorization are unavailable.';
    }
  }

  get status(): ReviewView['status'] {
    return this.view().status;
  }
}
