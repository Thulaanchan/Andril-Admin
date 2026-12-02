import { Routes } from '@angular/router';
import { canonicalReviewRoute } from '../shell/pages/canonical-review-route';
import { audienceComparison } from './pages/audience-comparison/audience-comparison';

export const audienceReviewRoutes: Routes = [
  canonicalReviewRoute('analytics/audience-comparison', audienceComparison),
];
