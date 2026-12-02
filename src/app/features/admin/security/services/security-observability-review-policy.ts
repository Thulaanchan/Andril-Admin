import { ReviewView } from '../../../../shared/components/review-presentation/review-view';

const statuses = new Set<ReviewView['status']>([
  'loading',
  'empty',
  'unavailable',
  'denied',
  'error',
  'not-found',
]);

/** Security event, incident, and evidence payloads are discarded until exact contracts and disclosure authority exist. */
export function projectSecurityObservabilityReview(raw: ReviewView): ReviewView {
  if (!raw || raw.status === 'ready') return Object.freeze({ status: 'unavailable' });
  return Object.freeze({
    status: statuses.has(raw.status) ? raw.status : 'unavailable',
  });
}
