import { ReviewView } from '../../../../shared/components/review-presentation/review-view';

const statuses = new Set<ReviewView['status']>([
  'loading',
  'empty',
  'unavailable',
  'denied',
  'error',
  'not-found',
]);

/** Ticket evidence and feedback require exact resource authority; article publication is denied. */
export function projectReview(
  raw: ReviewView,
  expectedScreen: 'AD40' | 'AD42' | 'AD43',
  expectedResourceId?: string | null,
): ReviewView {
  if (!raw) return Object.freeze({ status: 'unavailable' });
  if (raw.status !== 'ready')
    return Object.freeze({ status: statuses.has(raw.status) ? raw.status : 'unavailable' });
  if (!raw.data || raw.data.screen !== expectedScreen)
    return Object.freeze({ status: 'not-found' });
  if (expectedResourceId && raw.data.resourceId !== expectedResourceId)
    return Object.freeze({ status: 'not-found' });
  return Object.freeze({ status: 'denied' });
}
