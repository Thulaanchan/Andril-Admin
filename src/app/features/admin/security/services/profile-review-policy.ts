import { ReviewView } from '../../../../shared/components/review-presentation/review-view';

const statuses = new Set<ReviewView['status']>([
  'loading',
  'empty',
  'unavailable',
  'denied',
  'error',
  'not-found',
]);

/** Profile, MFA and session details are discarded until the existing session source exposes them safely. */
export function projectProfileReview(raw: ReviewView): ReviewView {
  if (!raw) return Object.freeze({ status: 'unavailable' });
  if (raw.status === 'ready') return Object.freeze({ status: 'unavailable' });
  return Object.freeze({ status: statuses.has(raw.status) ? raw.status : 'unavailable' });
}
