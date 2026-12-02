import { Routes } from '@angular/router';
import { canonicalReviewRoute } from '../shell/pages/canonical-review-route';
import { deliveryLedger, dispatchFailure, noticeDetails } from './pages/review/notice-delivery';

import { dispatchRules, templateLibrary } from './pages/review/templates-and-rules';

import {
  campaignAnalytics,
  campaignDirectory,
  campaignWizard,
  segmentDirectory,
  segmentHistory,
  segmentProfile,
  segmentUsage,
  segmentWizard,
} from './pages/review/campaigns-and-segments';

export const notificationsReviewRoutes: Routes = [
  canonicalReviewRoute('notifications/delivery-logs', deliveryLedger),
  canonicalReviewRoute('notifications/failures/:id', dispatchFailure),
  canonicalReviewRoute('notifications/templates', templateLibrary),
  canonicalReviewRoute('notifications/rules', dispatchRules),
  canonicalReviewRoute('notifications/campaigns', campaignDirectory),
  canonicalReviewRoute('notifications/campaigns/create', campaignWizard),
  canonicalReviewRoute('notifications/campaigns/:id/analytics', campaignAnalytics),
  canonicalReviewRoute('notifications/audience', segmentDirectory),
  canonicalReviewRoute('notifications/audience/create', segmentWizard),
  canonicalReviewRoute('notifications/audience/segments/:id', segmentProfile, {
    usage: segmentUsage,
    history: segmentHistory,
  }),

  canonicalReviewRoute('notifications/:id', noticeDetails),
];
