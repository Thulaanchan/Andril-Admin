import { describe, expect, it } from 'vitest';
import { projectReview as projectNotification } from '../../notifications/services/notifications-review-policy';
import { projectReview as projectAnalytics } from '../../analytics/services/analytics-review-policy';
import { projectReview as projectSupport } from './support-review-policy';
import {
  AD23_PRIVATE_VIEW,
  AD24_PRIVATE_VIEW,
  AD40_PRIVATE_VIEW,
  AD42_PRIVATE_VIEW,
  AD43_PRIVATE_VIEW,
} from '../../../../../../tests/fixtures/notifications-analytics-support.fixture';

describe('Notifications, analytics and support minimization policies', () => {
  it('removes notification payloads and all recipient scopes before component state', () => {
    expect(projectNotification(AD23_PRIVATE_VIEW)).toEqual({ status: 'unavailable' });
  });

  it('removes aggregates and chart material until metric authority is verified', () => {
    expect(projectAnalytics(AD24_PRIVATE_VIEW)).toEqual({ status: 'unavailable' });
  });

  it('requires an exact ticket resource and suppresses ticket evidence', () => {
    expect(projectSupport(AD40_PRIVATE_VIEW, 'AD40', 'foreign-ticket')).toEqual({
      status: 'not-found',
    });
    expect(projectSupport(AD40_PRIVATE_VIEW, 'AD40', 'TEST-K-TICKET-01')).toEqual({
      status: 'denied',
    });
  });

  it('denies article publication and feedback details even for ready synthetic responses', () => {
    expect(projectSupport(AD42_PRIVATE_VIEW, 'AD42')).toEqual({ status: 'denied' });
    expect(projectSupport(AD43_PRIVATE_VIEW, 'AD43')).toEqual({ status: 'denied' });
  });

  it('returns not-found for a mismatched resource screen instead of substituting records', () => {
    expect(projectSupport(AD40_PRIVATE_VIEW, 'AD43')).toEqual({ status: 'not-found' });
  });
});
