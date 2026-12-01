import { ReviewView } from '../../../../shared/components/review-presentation/review-view';

const statuses = new Set<ReviewView['status']>([
  'loading',
  'empty',
  'unavailable',
  'denied',
  'error',
  'not-found',
]);

/** Role and grant payloads stay out of Admin state until an exact contract is approved. */
export function projectRolesReview(raw: ReviewView): ReviewView {
  if (!raw) return Object.freeze({ status: 'unavailable' });
  if (raw.status === 'ready') return Object.freeze({ status: 'unavailable' });
  return Object.freeze({ status: statuses.has(raw.status) ? raw.status : 'unavailable' });
}
