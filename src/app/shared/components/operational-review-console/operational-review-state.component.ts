import { Component, computed, input } from '@angular/core';
import { ReviewView } from '../review-presentation/review-view';

const messages: Readonly<
  Record<Exclude<ReviewView['status'], 'ready'>, { title: string; detail: string }>
> = {
  loading: {
    title: 'Checking authorized availability',
    detail:
      'A permitted read is in progress. No operational value is displayed before it is validated.',
  },
  empty: {
    title: 'No records are available to display',
    detail: 'The authorized source returned no records for this view.',
  },
  unavailable: {
    title: 'Operational data unavailable',
    detail:
      'No approved data source is connected. Unavailable does not mean zero, healthy, or safe.',
  },
  denied: {
    title: 'Access denied',
    detail: 'The current session has no verified read permission for this screen.',
  },
  error: {
    title: 'Unable to load review data',
    detail: 'The result could not be verified. Provider details are not shown.',
  },
  'invalid-input': {
    title: 'Invalid lookup identifier',
    detail: 'Check the identifier and try again.',
  },
  'invalid-response': {
    title: 'Unable to verify review data',
    detail: 'Try a fresh lookup. Service response details are withheld.',
  },
  'not-found': {
    title: 'Requested record unavailable',
    detail: 'The requested resource could not be matched to this screen.',
  },
};

export function projectSafeReviewStatus(view: ReviewView | null | undefined): ReviewView {
  if (!view || view.status === 'ready') return Object.freeze({ status: 'unavailable' });
  if (!Object.hasOwn(messages, view.status)) return Object.freeze({ status: 'unavailable' });
  return Object.freeze({ status: view.status });
}

@Component({
  selector: 'app-operational-review-state',
  standalone: true,
  templateUrl: './operational-review-state.component.html',
  styleUrl: './operational-review-state.component.scss',
})
export class OperationalReviewStateComponent {
  readonly view = input<ReviewView, ReviewView>(
    { status: 'unavailable' },
    { transform: projectSafeReviewStatus },
  );
  readonly message = computed(
    () => messages[this.view().status as Exclude<ReviewView['status'], 'ready'>],
  );
}
