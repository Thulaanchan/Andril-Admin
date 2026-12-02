import { Routes } from '@angular/router';
import { canonicalReviewRoute } from '../shell/pages/canonical-review-route';
import {
  activity,
  activityTimeline,
  eventInvestigation,
} from './pages/activity-review/activity-analytics';
import {
  audienceInsights,
  engagement,
  retention,
} from './pages/activity-review/audience-analytics';
import { audienceComparison } from './pages/audience-comparison/audience-comparison';

export const audienceReviewRoutes: Routes = [
  canonicalReviewRoute('analytics/audience-comparison', audienceComparison),
  canonicalReviewRoute('analytics/audience-insights', audienceInsights),
  canonicalReviewRoute('analytics/engagement', engagement),
  canonicalReviewRoute('analytics/retention', retention),
  canonicalReviewRoute('analytics/user-activity', activity),
  canonicalReviewRoute('analytics/user-timeline', activityTimeline),
  canonicalReviewRoute('analytics/events/:id', eventInvestigation),
];
