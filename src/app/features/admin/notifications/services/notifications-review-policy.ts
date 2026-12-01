import { ReviewView } from '../../../../shared/components/review-presentation/review-view';
import { ModuleScope } from '../../../../core/models/module-scope/module-scope';

const statuses = new Set<ReviewView['status']>([
  'loading',
  'empty',
  'unavailable',
  'denied',
  'error',
  'not-found',
]);

/** Notification payloads stay out of Admin state until an approved Admin read contract exists. */
export function projectReview(
  raw: ReviewView,
  _modules: readonly ModuleScope[] = [],
  expectedScreen = 'AD23',
): ReviewView {
  if (!raw) return Object.freeze({ status: 'unavailable' });
  if (raw.status !== 'ready')
    return Object.freeze({ status: statuses.has(raw.status) ? raw.status : 'unavailable' });
  if (!raw.data || raw.data.screen !== expectedScreen)
    return Object.freeze({ status: 'not-found' });
  return Object.freeze({ status: 'unavailable' });
}
